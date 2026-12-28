// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "SendaNucleo",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "SendaNucleo", targets: ["SendaNucleo"])],
    targets: [
        .target(name: "SendaNucleo"),
        .executableTarget(name: "ver", dependencies: ["SendaNucleo"]),
        .testTarget(name: "SendaNucleoTests", dependencies: ["SendaNucleo"]),
    ]
)
