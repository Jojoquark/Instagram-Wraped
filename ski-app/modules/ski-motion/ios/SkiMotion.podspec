Pod::Spec.new do |s|
  s.name           = 'SkiMotion'
  s.version        = '1.0.0'
  s.summary        = 'Bewegungsdaten für die Technikanalyse'
  s.description    = 'Drehrate um die Senkrechte und Belastung in g, 10 Werte pro Sekunde'
  s.author         = 'Falllinie'
  s.homepage       = 'https://github.com/jojoquark/instagram-wraped'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
