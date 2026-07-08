import { network } from "hardhat";

const FACTORY = "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707";

let pass = 0, fail = 0;
function check(label, ok, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${extra ? "  (" + extra + ")" : ""}`);
  ok ? pass++ : fail++;
}

async function main() {
  const { ethers } = await network.connect("localhost");
  const [A, B, C] = await ethers.getSigners();

  const factory = await ethers.getContractAt("GroupFactory", FACTORY, A);

  // ── B1/B2: createGroup([A,B]) then addMember(C) via ledger ──
  const tx = await factory.createGroup("TestTrip", [A.address, B.address]);
  const rc = await tx.wait();
  const evt = rc.logs.map(l => { try { return factory.interface.parseLog(l); } catch { return null; } })
                     .find(e => e && e.name === "GroupCreated");
  const ledgerAddr = evt.args.groupContract;
  console.log("Ledger deployed at:", ledgerAddr);

  check("B1: isFactoryGroup(ledger) == true", await factory.isFactoryGroup(ledgerAddr));

  const ledger = await ethers.getContractAt("ExpenseLedger", ledgerAddr, A);
  await (await ledger.addMember(C.address)).wait();
  const cGroups = await factory.getUserGroups(C.address);
  check("B1/B2: getUserGroups(C) contains ledger after addMember(C)",
        cGroups.map(a => a.toLowerCase()).includes(ledgerAddr.toLowerCase()));

  // Direct registerMember from an EOA must revert
  let reverted = false;
  try { await (await factory.registerMember(C.address)).wait(); } catch { reverted = true; }
  check("B1: registerMember from non-ledger reverts", reverted);

  // ── B3: payer must be in split ──
  reverted = false;
  try {
    // A pays but split is only [B, C]
    await (await ledger.addExpense("name=BadTrip", 10000n, [B.address, C.address], [50n, 50n])).wait();
  } catch { reverted = true; }
  check("B3: addExpense with payer NOT in split reverts", reverted);

  let ok = true;
  try {
    await (await ledger.addExpense("name=GoodTrip", 30000n, [A.address, B.address, C.address], [34n, 33n, 33n])).wait();
  } catch (e) { ok = false; console.log("  error:", e.shortMessage || e.message); }
  check("B3: addExpense with payer in split succeeds", ok);

  const expenses = await ledger.getExpenses();
  check("getExpenses returns 1 expense with name= description",
        expenses.length === 1 && expenses[0].description === "name=GoodTrip",
        `count=${expenses.length}`);

  // ── B4: register many users, no duplicate codes ──
  const registry = await ethers.deployContract("UserRegistry");
  await registry.waitForDeployment();
  const N = 30;
  const codes = new Set();
  const funder = A;
  for (let i = 0; i < N; i++) {
    const w = ethers.Wallet.createRandom().connect(ethers.provider);
    await (await funder.sendTransaction({ to: w.address, value: ethers.parseEther("0.1") })).wait();
    await (await registry.connect(w).register("user" + i, "")).wait();
    codes.add(await registry.getReferralCode(w.address));
  }
  check(`B4: ${N} registrations produced ${codes.size} unique codes`, codes.size === N);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exitCode = fail ? 1 : 0;
}

main().catch(e => { console.error(e); process.exitCode = 1; });
