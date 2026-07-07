import { network } from "hardhat";

async function main() {
  // Pick the target network from DEPLOY_NETWORK (e.g. "sepolia").
  // When unset, connect() uses Hardhat's default (in-memory) network.
  const targetNetwork = process.env.DEPLOY_NETWORK;
  const { ethers } = await network.connect(targetNetwork);

  const label = targetNetwork || "default (in-memory)";
  console.log("Deploying FuelSplit contracts to:", label);

  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address, "\n");

  // --- Top-level singletons ---------------------------------------------
  // None of these take constructor arguments, and none depend on another's
  // deployed address, so deploy order is not significant. ExpenseLedger is
  // intentionally NOT deployed here: it is a per-group contract that
  // GroupFactory.createGroup() instantiates at runtime with (name, creator,
  // members). Deploying it standalone would just create an orphan instance.

  const userRegistry = await ethers.deployContract("UserRegistry");
  await userRegistry.waitForDeployment();
  const userRegistryAddress = await userRegistry.getAddress();
  console.log("UserRegistry deployed:", userRegistryAddress);

  const referralRegistry = await ethers.deployContract("ReferralRegistry");
  await referralRegistry.waitForDeployment();
  const referralRegistryAddress = await referralRegistry.getAddress();
  console.log("ReferralRegistry deployed:", referralRegistryAddress);

  const groupFactory = await ethers.deployContract("GroupFactory");
  await groupFactory.waitForDeployment();
  const groupFactoryAddress = await groupFactory.getAddress();
  console.log("GroupFactory deployed:", groupFactoryAddress);

  // --- Copy-paste-friendly summary --------------------------------------
  console.log("\n========================================================");
  console.log(" FuelSplit deployment complete  (" + label + ")");
  console.log("========================================================");
  console.log("USER_REGISTRY_ADDRESS=" + userRegistryAddress);
  console.log("REFERRAL_REGISTRY_ADDRESS=" + referralRegistryAddress);
  console.log("GROUP_FACTORY_ADDRESS=" + groupFactoryAddress);
  console.log("========================================================\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
