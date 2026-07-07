# Sample Hardhat 3 Project (minimal)

This project has a minimal setup of Hardhat 3, without any plugins.

## What's included?

The project includes native support for TypeScript, Hardhat scripts, tasks, and support for Solidity compilation and tests.
"# fuelsplit_contracts" 

## Known Limitations

The following are known issues in the currently deployed contracts. They are
documented here rather than fixed because fixing them requires redeploying the
affected contracts (new addresses, `Config.java` update), which is out of scope
at the current demo scale.

### UserRegistry `_generateCode` — no referral-code uniqueness guard

`_generateCode` derives an 8-hex-character referral code from
`keccak256(wallet, timestamp)`. There is no check that the generated code is
unused, so a collision would overwrite an existing user's
`referralCodeToAddress` mapping, silently reassigning their referral code to a
different wallet. The probability of a collision is very low at demo scale
(8 hex chars ≈ 4.3 billion values), so this is accepted for now. A proper fix
(loop until an unused code is found, or otherwise guard uniqueness) requires a
redeploy: a new contract address and a corresponding `Config.java` update.

### ExpenseLedger `addExpense` — payer not in split members over-charges others

`addExpense` computes `payerShare` from the payer's presence in
`_splitMembers`. If the payer is **not** included in `_splitMembers`,
`payerShare` stays `0` and the full expense amount is split across the other
members, over-charging them (the payer effectively contributes nothing toward
their own share). Callers must include the payer in `_splitMembers` to get a
correct split. Fixing this in the contract requires redeploying
`GroupFactory`.
