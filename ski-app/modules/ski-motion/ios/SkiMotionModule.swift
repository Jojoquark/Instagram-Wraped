import CoreMotion
import ExpoModulesCore

/// Läuft im Hintergrund weiter, solange die Standortaufzeichnung die App wach hält.
/// Luftdruck wird nicht gemeldet, weil iOS ihn bereits in die Höhe einrechnet.
public final class SkiMotionModule: Module {
  private let manager = CMMotionManager()
  private let queue: OperationQueue = {
    let q = OperationQueue()
    q.maxConcurrentOperationCount = 1
    return q
  }()

  private let step = 0.1
  private let valuesPerChunk = 20

  // Nur auf `queue` verwendet
  private var bucketStart = 0.0
  private var chunkStart = 0.0
  private var yawSum = 0.0
  private var gSum = 0.0
  private var count = 0
  private var up: [Double] = [0, 0, 0]
  private var yaw: [Double] = []
  private var load: [Double] = []

  public func definition() -> ModuleDefinition {
    Name("SkiMotion")

    Events("motion")

    Function("start") { () -> Bool in
      return self.start()
    }

    Function("stop") {
      self.manager.stopDeviceMotionUpdates()
    }

    OnDestroy {
      self.manager.stopDeviceMotionUpdates()
    }
  }

  private func start() -> Bool {
    guard manager.isDeviceMotionAvailable else {
      return false
    }
    if manager.isDeviceMotionActive {
      return true
    }
    manager.deviceMotionUpdateInterval = 0.02
    manager.startDeviceMotionUpdates(to: queue) { [weak self] data, _ in
      guard let self, let data else {
        return
      }
      let r = data.rotationRate
      let g = data.gravity
      let a = data.userAcceleration
      // Auf iOS zeigt `gravity` nach unten, daher das Minus: positiv = Linkskurve
      let yawRate = -(r.x * g.x + r.y * g.y + r.z * g.z)
      let x = a.x + g.x
      let y = a.y + g.y
      let z = a.z + g.z
      let now = Date().timeIntervalSince1970
      let t = now - (ProcessInfo.processInfo.systemUptime - data.timestamp)
      self.up = [-g.x, -g.y, -g.z]
      self.add(t, yawRate, (x * x + y * y + z * z).squareRoot())
    }
    return true
  }

  private func add(_ t: Double, _ yawRate: Double, _ g: Double) {
    if bucketStart == 0 || t - bucketStart > 1 {
      // Start oder Lücke: Zeitraster neu beginnen
      flush()
      bucketStart = t
      chunkStart = t
      yawSum = 0
      gSum = 0
      count = 0
    }
    while t - bucketStart >= step {
      yaw.append(count > 0 ? yawSum / Double(count) : yawRate)
      load.append(count > 0 ? gSum / Double(count) : g)
      yawSum = 0
      gSum = 0
      count = 0
      bucketStart += step
      if yaw.count >= valuesPerChunk {
        flush()
      }
    }
    yawSum += yawRate
    gSum += g
    count += 1
  }

  private func flush() {
    if !yaw.isEmpty {
      sendEvent("motion", ["t0": (chunkStart * 1000).rounded(), "yaw": yaw, "g": load, "up": up])
      yaw.removeAll(keepingCapacity: true)
      load.removeAll(keepingCapacity: true)
    }
    chunkStart = bucketStart
  }
}
