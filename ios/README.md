# Muchineko for iPhone and iPad

Keep the `ios` and `web` folders together. The Xcode project copies the entire sibling `web` folder into the app bundle, including the artwork code, sound effects and offline fonts.

Open `ios/Muchineko.xcodeproj` on a Mac with Xcode. Choose the Muchineko scheme and an iPhone or iPad simulator, then run. The deployment target is iOS 15.

For a physical device, select your team in **Signing & Capabilities** and set a unique bundle identifier if your team requires one. Connect the device, choose it as the run destination and press Run.

To check a simulator build from this directory on a Mac, run

```sh
xcodebuild -project Muchineko.xcodeproj -scheme Muchineko -configuration Debug -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

The app launches in landscape. Tap to begin, tap again near a roof edge and hold for longer jumps. Pause with the two bars at the upper right. Scores are stored locally.
