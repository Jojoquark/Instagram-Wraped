package expo.modules.skimotion

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.HandlerThread
import android.os.PowerManager
import android.os.SystemClock
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.sqrt

/**
 * Liest Drehrate, Beschleunigung und Luftdruck auch bei ausgeschaltetem Bildschirm.
 * Der Prozess selbst wird vom Standort-Vordergrunddienst (expo-location) am Leben gehalten.
 */
class SkiMotionModule : Module(), SensorEventListener {
  private var thread: HandlerThread? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private val gravity = FloatArray(3)
  private var hasGravity = false
  private var pressure: Float? = null
  private var lastG = 1.0

  private var bucketStart = 0L
  private var yawSum = 0.0
  private var gSum = 0.0
  private var count = 0
  private var chunkStart = 0L
  private val yaw = ArrayList<Double>(VALUES)
  private val g = ArrayList<Double>(VALUES)

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("SkiMotion")

    Events("motion")

    Function("start") {
      start()
    }

    Function("stop") {
      stop()
    }

    OnDestroy {
      stop()
    }
  }

  @Synchronized
  private fun start(): Boolean {
    if (thread != null) return true
    val manager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    val gyro = manager.getDefaultSensor(Sensor.TYPE_GYROSCOPE)
    val accelerometer = manager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    val barometer = manager.getDefaultSensor(Sensor.TYPE_PRESSURE)
    if ((gyro == null || accelerometer == null) && barometer == null) return false

    val worker = HandlerThread("SkiMotion").also { it.start() }
    val handler = Handler(worker.looper)
    thread = worker
    reset()
    if (gyro != null && accelerometer != null) {
      manager.registerListener(this, accelerometer, PERIOD_US, handler)
      manager.registerListener(this, gyro, PERIOD_US, handler)
    }
    barometer?.let { manager.registerListener(this, it, 1_000_000, handler) }

    val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
    wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "falllinie:motion").apply {
      setReferenceCounted(false)
      acquire(MAX_DAY_MS)
    }
    return true
  }

  @Synchronized
  private fun stop() {
    val running = thread ?: return
    (appContext.reactContext?.getSystemService(Context.SENSOR_SERVICE) as? SensorManager)?.unregisterListener(this)
    running.quitSafely()
    thread = null
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
  }

  private fun reset() {
    hasGravity = false
    bucketStart = 0L
    yawSum = 0.0
    gSum = 0.0
    count = 0
    yaw.clear()
    g.clear()
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  override fun onSensorChanged(event: SensorEvent) {
    val v = event.values
    when (event.sensor.type) {
      Sensor.TYPE_PRESSURE -> {
        pressure = v[0]
        // Ohne Gyroskop gibt es keine Bewegungspakete, der Luftdruck wird dann allein gemeldet.
        if (!hasGravity) sendEvent("motion", mapOf("t0" to epoch(event), "yaw" to emptyList<Double>(), "g" to emptyList<Double>(), "p" to v[0].toDouble()))
      }
      Sensor.TYPE_ACCELEROMETER -> {
        lastG = norm(v) / SensorManager.GRAVITY_EARTH
        // Tiefpass: Übrig bleibt die Schwerkraft, sie zeigt auf Android nach oben.
        val k = if (hasGravity) 0.02f else 1f
        for (i in 0..2) gravity[i] += (v[i] - gravity[i]) * k
        hasGravity = true
      }
      Sensor.TYPE_GYROSCOPE -> {
        if (!hasGravity) return
        val n = norm(gravity)
        if (n < 1) return
        add(epoch(event), (v[0] * gravity[0] + v[1] * gravity[1] + v[2] * gravity[2]) / n, lastG)
      }
    }
  }

  private fun add(t: Long, yawRate: Double, load: Double) {
    if (bucketStart == 0L || t - bucketStart > 1000) {
      // Start oder Lücke: Zeitraster neu beginnen
      flush()
      bucketStart = t
      chunkStart = t
      yawSum = 0.0
      gSum = 0.0
      count = 0
    }
    while (t - bucketStart >= STEP_MS) {
      yaw.add(if (count > 0) yawSum / count else yawRate)
      g.add(if (count > 0) gSum / count else load)
      yawSum = 0.0
      gSum = 0.0
      count = 0
      bucketStart += STEP_MS
      if (yaw.size >= VALUES) flush()
    }
    yawSum += yawRate
    gSum += load
    count++
  }

  private fun flush() {
    if (yaw.isNotEmpty()) {
      sendEvent("motion", mapOf("t0" to chunkStart, "yaw" to yaw.toList(), "g" to g.toList(), "up" to up(), "p" to pressure?.toDouble()))
      yaw.clear()
      g.clear()
    }
    chunkStart = bucketStart
  }

  /** Richtung nach oben aus Sicht des Handys, Länge 1 */
  private fun up(): List<Double>? {
    val n = norm(gravity)
    return if (n < 1) null else gravity.map { it / n }
  }

  private fun norm(v: FloatArray) = sqrt((v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).toDouble())

  private fun epoch(event: SensorEvent) =
    System.currentTimeMillis() - (SystemClock.elapsedRealtimeNanos() - event.timestamp) / 1_000_000

  companion object {
    private const val PERIOD_US = 20_000
    private const val STEP_MS = 100L
    private const val VALUES = 20
    private const val MAX_DAY_MS = 14L * 60 * 60 * 1000
  }
}
