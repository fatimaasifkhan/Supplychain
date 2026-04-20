import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { contractAddress, contractABI } from "./contract";

function App() {
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState("");
  const [isManufacturer, setIsManufacturer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [productCount, setProductCount] = useState(0);

  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [pid, setPid] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [deliverPid, setDeliverPid] = useState("");
  const [historyPid, setHistoryPid] = useState("");
  const [history, setHistory] = useState([]);
  const [productDetails, setProductDetails] = useState(null);

  const connectWallet = async () => {
    try {
      setLoading(true);
      if (!window.ethereum) { alert("Please install MetaMask!"); return; }
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x7A69" }] });
      } catch (e) {
        if (e.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{ chainId: "0x7A69", chainName: "Hardhat Local", nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 }, rpcUrls: ["http://127.0.0.1:8545/"] }]
          });
        }
      }
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const cont = new ethers.Contract(contractAddress, contractABI, signer);
      setContract(cont); setAccount(accounts[0]);
      try { const mfg = await cont.manufacturer(); setIsManufacturer(mfg.toLowerCase() === accounts[0].toLowerCase()); } catch {}
      try { const c = await cont.productCount(); setProductCount(Number(c)); } catch {}
      alert("Wallet Connected!");
    } catch (err) { alert("Error: " + err.message); }
    finally { setLoading(false); }
  };

  const registerProduct = async () => {
    if (!contract) { alert("Connect wallet first!"); return; }
    if (!name || !desc) { alert("Please fill all fields!"); return; }
    if (!isManufacturer) { alert("Only Manufacturer can do this!"); return; }
    try {
      setLoading(true);
      const tx = await contract.registerProduct(name, desc);
      await tx.wait();
      const c = await contract.productCount(); setProductCount(Number(c));
      alert("Product Added! ID = " + c);
      setName(""); setDesc("");
    } catch (err) { alert("Error: " + (err.reason || err.message)); }
    finally { setLoading(false); }
  };

  const transferProduct = async () => {
    if (!contract) { alert("Connect wallet first!"); return; }
    if (!pid || !newOwner) { alert("Please fill all fields!"); return; }
    if (!ethers.isAddress(newOwner)) { alert("Invalid address!"); return; }
    try {
      setLoading(true);
      const tx = await contract.transferProduct(pid, newOwner);
      await tx.wait();
      alert("Product Transferred!"); setPid(""); setNewOwner("");
    } catch (err) { alert("Error: " + (err.reason || err.message)); }
    finally { setLoading(false); }
  };

  const markDelivered = async () => {
    if (!contract) { alert("Connect wallet first!"); return; }
    if (!deliverPid) { alert("Enter Product ID!"); return; }
    try {
      setLoading(true);
      const tx = await contract.markDelivered(deliverPid);
      await tx.wait();
      alert("Marked as Delivered!"); setDeliverPid("");
    } catch (err) { alert("Error: " + (err.reason || err.message)); }
    finally { setLoading(false); }
  };

  const getProductDetails = async () => {
    if (!contract) { alert("Connect wallet first!"); return; }
    if (!historyPid) { alert("Enter Product ID!"); return; }
    try {
      setLoading(true);
      const p = await contract.products(historyPid);
      if (p.id == 0) { alert("Product not found!"); setProductDetails(null); return; }
      setProductDetails({ id: Number(p.id), name: p.name, description: p.description, owner: p.owner, status: ["Manufactured", "In Transit", "Delivered"][Number(p.status)] || "Unknown" });
    } catch { alert("Product not found!"); setProductDetails(null); }
    finally { setLoading(false); }
  };

  const getHistory = async () => {
    if (!contract) { alert("Connect wallet first!"); return; }
    if (!historyPid) { alert("Enter Product ID!"); return; }
    try {
      setLoading(true);
      const h = await contract.getHistory(historyPid);
      const roles = ["Manufacturer", "Distributor", "Retailer", "Consumer"];
      setHistory(h.map((addr, i) => ({ address: addr, step: i + 1, role: roles[i] || "Unknown" })));
      if (h.length === 0) alert("No history found!");
    } catch { alert("Error fetching history!"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", (a) => { if (a.length > 0) { setAccount(a[0]); window.location.reload(); } else { setAccount(""); setContract(null); } });
      window.ethereum.on("chainChanged", () => window.location.reload());
    }
  }, []);

  return (
    <div style={{ padding: "20px", fontFamily: "Arial", backgroundColor: "lightyellow", minHeight: "100vh" }}>

      <h1 style={{ textAlign: "center", color: "darkgreen" }}>Supply Chain DApp</h1>
      <h3 style={{ textAlign: "center", color: "gray" }}>Made by: Fatima</h3>
      <hr />

      <div style={{ textAlign: "center", marginBottom: "20px" }}>
        <button onClick={connectWallet} disabled={loading} style={{ backgroundColor: "green", color: "white", padding: "10px 20px", fontSize: "16px", cursor: "pointer" }}>
          Connect Wallet
        </button>
        <br /><br />
        {account && (
          <div>
            <p>Account: {account}</p>
            <p>Network: Hardhat Local</p>
            <p>Total Products: {productCount}</p>
            {isManufacturer && <p style={{ color: "green" }}>You are the Manufacturer</p>}
          </div>
        )}
      </div>

      <hr />

      {account && (
        <div>

          {/* register */}
          <div style={{ backgroundColor: "lightgreen", padding: "15px", marginBottom: "15px", border: "1px solid green" }}>
            <h2>Register New Product</h2>
            {!isManufacturer && <p style={{ color: "red" }}>Only Manufacturer can register products!</p>}
            <br />
            <label>Product Name:</label><br />
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              disabled={!isManufacturer || loading}
              style={{ width: "300px", padding: "5px", marginBottom: "10px" }}
            /><br />
            <label>Description:</label><br />
            <input
              type="text"
              value={desc}
              onChange={e => setDesc(e.target.value)}
              disabled={!isManufacturer || loading}
              style={{ width: "300px", padding: "5px", marginBottom: "10px" }}
            /><br />
            <button onClick={registerProduct} disabled={!isManufacturer || loading} style={{ backgroundColor: "darkgreen", color: "white", padding: "8px 16px", cursor: "pointer" }}>
              {loading ? "Please wait..." : "Register Product"}
            </button>
          </div>

          {/* transfer */}
          <div style={{ backgroundColor: "lightyellow", padding: "15px", marginBottom: "15px", border: "1px solid orange" }}>
            <h2>Transfer Product</h2>
            <label>Product ID:</label><br />
            <input
              type="number"
              value={pid}
              onChange={e => setPid(e.target.value)}
              disabled={loading}
              style={{ width: "300px", padding: "5px", marginBottom: "10px" }}
            /><br />
            <label>New Owner Address:</label><br />
            <input
              type="text"
              value={newOwner}
              onChange={e => setNewOwner(e.target.value)}
              disabled={loading}
              style={{ width: "300px", padding: "5px", marginBottom: "10px" }}
            /><br />
            <button onClick={transferProduct} disabled={loading} style={{ backgroundColor: "orange", color: "white", padding: "8px 16px", cursor: "pointer" }}>
              {loading ? "Please wait..." : "Transfer"}
            </button>
          </div>

          {/* mark delivered */}
          <div style={{ backgroundColor: "lightblue", padding: "15px", marginBottom: "15px", border: "1px solid blue" }}>
            <h2>Mark as Delivered</h2>
            <label>Product ID:</label><br />
            <input
              type="number"
              value={deliverPid}
              onChange={e => setDeliverPid(e.target.value)}
              disabled={loading}
              style={{ width: "300px", padding: "5px", marginBottom: "10px" }}
            /><br />
            <button onClick={markDelivered} disabled={loading} style={{ backgroundColor: "blue", color: "white", padding: "8px 16px", cursor: "pointer" }}>
              {loading ? "Please wait..." : "Mark Delivered"}
            </button>
          </div>

          {/* view */}
          <div style={{ backgroundColor: "lavender", padding: "15px", marginBottom: "15px", border: "1px solid purple" }}>
            <h2>View Product / History</h2>
            <label>Product ID:</label><br />
            <input
              type="number"
              value={historyPid}
              onChange={e => setHistoryPid(e.target.value)}
              disabled={loading}
              style={{ width: "300px", padding: "5px", marginBottom: "10px" }}
            /><br />
            <button onClick={getProductDetails} disabled={loading} style={{ backgroundColor: "purple", color: "white", padding: "8px 16px", cursor: "pointer", marginRight: "10px" }}>
              Get Details
            </button>
            <button onClick={getHistory} disabled={loading} style={{ backgroundColor: "purple", color: "white", padding: "8px 16px", cursor: "pointer" }}>
              Get History
            </button>
          </div>

          {/* product details result */}
          {productDetails && (
            <div style={{ border: "1px solid black", padding: "15px", marginBottom: "15px", backgroundColor: "white" }}>
              <h3>Product Details:</h3>
              <p>ID: {productDetails.id}</p>
              <p>Name: {productDetails.name}</p>
              <p>Description: {productDetails.description}</p>
              <p>Owner: {productDetails.owner}</p>
              <p>Status: {productDetails.status}</p>
            </div>
          )}

          {/* history */}
          {history.length > 0 && (
            <div style={{ border: "1px solid black", padding: "15px", backgroundColor: "white" }}>
              <h3>Product History:</h3>
              {history.map((item, idx) => (
                <div key={idx} style={{ borderBottom: "1px solid gray", paddingBottom: "8px", marginBottom: "8px" }}>
                  <p>Step {item.step}: {item.role}</p>
                  <p>Address: {item.address}</p>
                </div>
              ))}
            </div>
          )}

        </div>
      )}

      <hr />
      <p style={{ textAlign: "center", color: "gray", fontSize: "13px" }}>Supply Chain DApp - Fatima</p>

    </div>
  );
}

export default App;