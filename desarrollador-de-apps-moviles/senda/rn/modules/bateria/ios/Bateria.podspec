Pod::Spec.new do |s|
  s.name         = 'Bateria'
  s.version      = '1.0.0'
  s.summary      = 'El nivel de batería, para Senda'
  s.author       = 'Senda'
  s.homepage     = 'https://docs.expo.dev/modules/'
  s.license      = 'MIT'
  s.platforms    = { :ios => '16.4' }
  s.source       = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,swift}'
end
