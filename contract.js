
export const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export const contractABI = [
  // Read Functions
  "function manufacturer() view returns (address)",
  "function productCount() view returns (uint256)",
  "function products(uint256) view returns (uint256 id, string name, string description, address owner, uint8 status)",
  "function getHistory(uint256) view returns (address[])",
  
  // Write Functions
  "function registerProduct(string memory _name, string memory _desc)",
  "function transferProduct(uint256 _id, address _newOwner)",
  "function markDelivered(uint256 _id)"
];