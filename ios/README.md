# Derive Fees, iOS

SwiftUI version of web version A (Fees, Tiers, Stake and the tier sheet), plus a simulated connect sheet. iOS 18 or later, iPhone, dark only.

Open `DeriveFees.xcodeproj` and run. The project is generated from `project.yml`; after adding files, run `xcodegen generate`.

- `Theme.swift`: colours, type and button styles from `app/src/index.css`
- `Components.swift`: matches `app/src/ui.tsx`
- `Model.swift`, `Tiering.swift`: match `data.ts`, `tiering.ts`, `format.ts`. Change rates in both places.
- `FeesRoot.swift`, `Sheets.swift`: the screens and sheets

Once connected, tap the wallet address to switch example accounts or disconnect.

Launch arguments open a given state: `-persona guest|newcomer|trader|owner|whale`, `-tab fees|tiers|stake`, `-sheet 1-5`, `-preview 1-5`, `-connect YES`.
