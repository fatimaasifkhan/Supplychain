const hre = require("hardhat");

async function main() {
  const Contract = await hre.ethers.getContractFactory("Fatima_supplychain");
  const contract = await Contract.deploy();

  await contract.deployed();

  console.log("Contract deployed to:", contract.address);
}

main();