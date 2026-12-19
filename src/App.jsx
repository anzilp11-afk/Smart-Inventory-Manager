
import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, Wallet,
  TrendingUp, AlertTriangle, Plus, Search, Pencil,
  Trash2, X, Download, Menu, IndianRupee,
  ArrowUpRight, ArrowDownRight, Boxes, BarChart3
} from "lucide-react";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value) || 0);

const initialProducts = [
  { id: 1, name: "Wireless Headphones", sku: "ELEC-001", category: "Electronics", cost: 850, price: 1299, stock: 24, minStock: 5 },
  { id: 2, name: "Cotton T-Shirt", sku: "FASH-002", category: "Fashion", cost: 250, price: 499, stock: 8, minStock: 10 },
  { id: 3, name: "Notebook Set", sku: "STAT-003", category: "Stationery", cost: 90, price: 149, stock: 45, minStock: 10 },
  { id: 4, name: "Water Bottle", sku: "HOME-004", category: "Home", cost: 180, price: 299, stock: 3, minStock: 5 }
];

function load(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [products, setProducts] = useState(() =>
    load("sim-products", initialProducts)
  );
  const [sales, setSales] = useState(() =>
    load("sim-sales", [])
  );
  const [expenses, setExpenses] = useState(() =>
    load("sim-expenses", [])
  );
  const [page, setPage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [editing, setEditing] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [productForm, setProductForm] = useState({
    name: "", sku: "", category: "General",
    cost: "", price: "", stock: "", minStock: "5"
  });
  const [saleForm, setSaleForm] = useState({
    productId: "", quantity: "1", fee: "0"
  });
  const [expenseForm, setExpenseForm] = useState({
    description: "", amount: ""
  });

  useEffect(() => {
    localStorage.setItem("sim-products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("sim-sales", JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem("sim-expenses", JSON.stringify(expenses));
  }, [expenses]);

  const totalStock = products.reduce((sum, p) => sum + Number(p.stock), 0);
  const inventoryValue = products.reduce(
    (sum, p) => sum + p.cost * p.stock, 0
  );
  const revenue = sales.reduce((sum, s) => sum + s.total, 0);
  const salesCost = sales.reduce((sum, s) => sum + s.cost, 0);
  const fees = sales.reduce((sum, s) => sum + s.fee, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const profit = revenue - salesCost - fees - totalExpenses;
  const lowStock = products.filter(p => p.stock <= p.minStock);

  const filteredProducts = useMemo(() => {
    return products.filter(p =>
      `${p.name} ${p.sku} ${p.category}`
        .toLowerCase().includes(search.toLowerCase())
    );
  }, [products, search]);

  function openProduct(product = null) {
    setEditing(product);
    setProductForm(product ? {
      ...product,
      cost: String(product.cost),
      price: String(product.price),
      stock: String(product.stock),
      minStock: String(product.minStock)
    } : {
      name: "", sku: "", category: "General",
      cost: "", price: "", stock: "", minStock: "5"
    });
    setModal("product");
  }

  function saveProduct(e) {
    e.preventDefault();
    const item = {
      ...productForm,
      id: editing ? editing.id : Date.now(),
      cost: Number(productForm.cost),
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      minStock: Number(productForm.minStock)
    };

    if (editing) {
      setProducts(old => old.map(p => p.id === editing.id ? item : p));
    } else {
      setProducts(old => [item, ...old]);
    }
    setModal("");
  }

  function deleteProduct(id) {
    if (window.confirm("Delete this product?")) {
      setProducts(old => old.filter(p => p.id !== id));
    }
  }

  function openSale() {
    setSaleForm({
      productId: products[0] ? String(products[0].id) : "",
      quantity: "1",
      fee: "0"
    });
    setModal("sale");
  }

  function saveSale(e) {
    e.preventDefault();
    const product = products.find(
      p => p.id === Number(saleForm.productId)
    );
    const quantity = Number(saleForm.quantity);
    const fee = Number(saleForm.fee);

    if (!product || quantity <= 0 || quantity > product.stock ||
        fee < 0 || !Number.isFinite(quantity) || !Number.isFinite(fee)) {
      alert("Check the product, quantity and platform fee.");
      return;
    }

    const total = product.price * quantity;
    const cost = product.cost * quantity;

    setProducts(old => old.map(p =>
      p.id === product.id
        ? { ...p, stock: p.stock - quantity }
        : p
    ));

    setSales(old => [{
      id: Date.now(),
      productName: product.name,
      quantity,
      total,
      cost,
      fee,
      date: new Date().toISOString()
    }, ...old]);

    setModal("");
  }

  function saveExpense(e) {
    e.preventDefault();
    const amount = Number(expenseForm.amount);
    if (!expenseForm.description.trim() || amount <= 0) return;

    setExpenses(old => [{
      id: Date.now(),
      description: expenseForm.description.trim(),
      amount,
      date: new Date().toISOString()
    }, ...old]);

    setExpenseForm({ description: "", amount: "" });
    setModal("");
  }

  function exportCSV() {
    const rows = [
      ["Name", "SKU", "Category", "Cost", "Selling Price", "Stock"],
      ...products.map(p => [
        p.name, p.sku, p.category, p.cost, p.price, p.stock
      ])
    ];
    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`
      ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "inventory-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const nav = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Products", icon: Package },
    { name: "Sales", icon: ShoppingCart },
    { name: "Expenses", icon: Wallet }
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-logo"><Boxes size={24}/></div>
          <div>
            <strong>StockWise</strong>
            <small>INVENTORY MANAGER</small>
          </div>
          <button className="close-menu" onClick={() => setMobileMenu(false)}>
            <X/>
          </button>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${page === item.name ? "nav-active" : ""}`}
                onClick={() => {
                  setPage(item.name);
                  setMobileMenu(false);
                  setSearch("");
                }}
              >
                <Icon size={19}/>
                {item.name}
                {item.name === "Products" && (
                  <span className="nav-count">{products.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="currency-icon"><IndianRupee size={18}/></div>
          <div>
            <strong>Indian Rupee</strong>
            <small>Currency · INR</small>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="top-left">
            <button className="mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)}>
              <Menu/>
            </button>
            <div>
              <span className="breadcrumb">WORKSPACE / {page.toUpperCase()}</span>
              <h1>{page}</h1>
            </div>
          </div>
          <div className="top-right">
            <span className="currency-pill">₹ INR</span>
            <div className="avatar">S</div>
          </div>
        </header>

        {page === "Dashboard" && (
          <>
            <section className="welcome-row">
              <div>
                <h2>Business overview 👋</h2>
                <p>Here's what's happening with your inventory today.</p>
              </div>
              <button className="btn-primary" onClick={() => openProduct()}>
                <Plus size={17}/> Add product
              </button>
            </section>

            <section className="stats-grid">
              {[
                { label: "Total products", value: products.length, icon: Package, tone: "blue" },
                { label: "Total stock units", value: totalStock.toLocaleString("en-IN"), icon: Boxes, tone: "purple" },
                { label: "Sales revenue", value: money(revenue), icon: TrendingUp, tone: "green" },
                { label: "Net profit", value: money(profit), icon: Wallet, tone: "orange" }
              ].map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <article className="stat-card" key={stat.label}>
                    <div className={`stat-icon ${stat.tone}`}><Icon size={21}/></div>
                    <span>{stat.label}</span>
                    <strong>{stat.value}</strong>
                    <small>Current records</small>
                  </article>
                );
              })}
            </section>

            <section className="dashboard-grid">
              <article className="panel inventory-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Inventory overview</h3>
                    <p>Current stock and purchase value</p>
                  </div>
                  <Package size={21}/>
                </div>
                <div className="inventory-total">
                  <span>Total inventory value</span>
                  <strong>{money(inventoryValue)}</strong>
                </div>
                <div className="progress-track">
                  <div style={{ width: `${products.length ? Math.min(100, products.filter(p => p.stock > p.minStock).length / products.length * 100) : 0}%` }}/>
                </div>
                <div className="inventory-foot">
                  <span>{products.filter(p => p.stock > p.minStock).length} healthy products</span>
                  <span>{lowStock.length} low stock</span>
                </div>
              </article>

              <article className="panel alert-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Low stock alerts</h3>
                    <p>Products that need attention</p>
                  </div>
                  <AlertTriangle size={21}/>
                </div>
                {lowStock.length ? lowStock.slice(0, 4).map(p => (
                  <div className="alert-row" key={p.id}>
                    <div className="product-dot">{p.name.slice(0, 1)}</div>
                    <div className="alert-name">
                      <strong>{p.name}</strong>
                      <small>{p.sku}</small>
                    </div>
                    <span className="stock-warning">{p.stock} left</span>
                  </div>
                )) : <div className="empty-state">All products are sufficiently stocked.</div>}
              </article>
            </section>

            <section className="panel recent-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent sales</h3>
                  <p>Your latest recorded transactions</p>
                </div>
                <button className="btn-secondary" onClick={() => setPage("Sales")}>View all</button>
              </div>
              {sales.length ? (
                sales.slice(0, 5).map(s => (
                  <div className="recent-row" key={s.id}>
                    <div className="recent-icon"><ShoppingCart size={17}/></div>
                    <div className="recent-name">
                      <strong>{s.productName}</strong>
                      <small>{s.quantity} units · {new Date(s.date).toLocaleDateString("en-IN")}</small>
                    </div>
                    <strong>{money(s.total)}</strong>
                  </div>
                ))
              ) : <div className="empty-state">No sales recorded yet. Record your first sale to see it here.</div>}
            </section>
          </>
        )}

        {page === "Products" && (
          <>
            <section className="welcome-row">
              <div>
                <h2>Product inventory</h2>
                <p>Manage your product catalogue and stock levels.</p>
              </div>
              <button className="btn-primary" onClick={() => openProduct()}>
                <Plus size={17}/> Add product
              </button>
            </section>

            <section className="panel table-panel">
              <div className="table-toolbar">
                <div className="search-field">
                  <Search size={18}/>
                  <input
                    placeholder="Search products, SKU or category..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <button className="btn-secondary" onClick={exportCSV}>
                  <Download size={16}/> Export CSV
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>SKU</th>
                      <th>CATEGORY</th>
                      <th>COST</th>
                      <th>SELLING PRICE</th>
                      <th>STOCK</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map(p => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong></td>
                        <td>{p.sku || "—"}</td>
                        <td>{p.category}</td>
                        <td>{money(p.cost)}</td>
                        <td>{money(p.price)}</td>
                        <td>
                          <span className={p.stock <= p.minStock ? "stock-badge warning" : "stock-badge"}>
                            {p.stock}
                          </span>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button title="Edit" onClick={() => openProduct(p)}><Pencil size={16}/></button>
                            <button title="Delete" onClick={() => deleteProduct(p.id)}><Trash2 size={16}/></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filteredProducts.length && <div className="empty-state">No products found.</div>}
              </div>
            </section>
          </>
        )}

        {page === "Sales" && (
          <>
            <section className="welcome-row">
              <div>
                <h2>Sales management</h2>
                <p>Record sales and calculate your net profit.</p>
              </div>
              <button className="btn-primary" onClick={openSale} disabled={!products.length}>
                <Plus size={17}/> Record sale
              </button>
            </section>

            <section className="stats-grid sales-stats">
              <article className="stat-card">
                <div className="stat-icon green"><TrendingUp/></div>
                <span>Total revenue</span><strong>{money(revenue)}</strong>
              </article>
              <article className="stat-card">
                <div className="stat-icon orange"><Wallet/></div>
                <span>Sales costs</span><strong>{money(salesCost)}</strong>
              </article>
              <article className="stat-card">
                <div className="stat-icon purple"><ArrowDownRight/></div>
                <span>Platform fees</span><strong>{money(fees)}</strong>
              </article>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div><h3>Sales history</h3><p>Recorded transactions</p></div>
              </div>
              {sales.length ? sales.map(s => (
                <div className="recent-row" key={s.id}>
                  <div className="recent-icon"><ShoppingCart size={17}/></div>
                  <div className="recent-name">
                    <strong>{s.productName}</strong>
                    <small>{s.quantity} units · {new Date(s.date).toLocaleDateString("en-IN")}</small>
                  </div>
                  <strong>{money(s.total)}</strong>
                </div>
              )) : <div className="empty-state">No sales recorded yet.</div>}
            </section>
          </>
        )}

        {page === "Expenses" && (
          <>
            <section className="welcome-row">
              <div>
                <h2>Business expenses</h2>
                <p>Keep track of your operating expenses.</p>
              </div>
              <button className="btn-primary" onClick={() => setModal("expense")}>
                <Plus size={17}/> Add expense
              </button>
            </section>

            <section className="stat-card expense-total">
              <div className="stat-icon orange"><Wallet/></div>
              <span>Total expenses</span>
              <strong>{money(totalExpenses)}</strong>
            </section>

            <section className="panel">
              <div className="panel-heading"><div><h3>Expense history</h3><p>All recorded expenses</p></div></div>
              {expenses.length ? expenses.map(e => (
                <div className="recent-row" key={e.id}>
                  <div className="recent-icon"><Wallet size={17}/></div>
                  <div className="recent-name">
                    <strong>{e.description}</strong>
                    <small>{new Date(e.date).toLocaleDateString("en-IN")}</small>
                  </div>
                  <strong>{money(e.amount)}</strong>
                </div>
              )) : <div className="empty-state">No expenses recorded yet.</div>}
            </section>
          </>
        )}

        <footer className="footer">
          <span>© {new Date().getFullYear()} StockWise Inventory Manager</span>
          <span>Built for smarter business management</span>
        </footer>
      </main>

      {mobileMenu && <div className="menu-overlay" onClick={() => setMobileMenu(false)}/>}

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <h2>
                {modal === "product" ? (editing ? "Edit product" : "Add new product") :
                 modal === "sale" ? "Record a sale" : "Add expense"}
              </h2>
              <button onClick={() => setModal("")}><X/></button>
            </div>

            {modal === "product" && (
              <form onSubmit={saveProduct}>
                <label>Product name</label>
                <input required value={productForm.name} onChange={e => setProductForm({...productForm, name:e.target.value})} placeholder="Enter product name"/>
                <label>SKU</label>
                <input value={productForm.sku} onChange={e => setProductForm({...productForm, sku:e.target.value})} placeholder="e.g. PROD-001"/>
                <label>Category</label>
                <input value={productForm.category} onChange={e => setProductForm({...productForm, category:e.target.value})}/>
                <div className="form-grid">
                  <div><label>Cost price (₹)</label><input required type="number" min="0" step="0.01" value={productForm.cost} onChange={e => setProductForm({...productForm, cost:e.target.value})}/></div>
                  <div><label>Selling price (₹)</label><input required type="number" min="0" step="0.01" value={productForm.price} onChange={e => setProductForm({...productForm, price:e.target.value})}/></div>
                  <div><label>Stock quantity</label><input required type="number" min="0" step="1" value={productForm.stock} onChange={e => setProductForm({...productForm, stock:e.target.value})}/></div>
                  <div><label>Low stock limit</label><input required type="number" min="0" step="1" value={productForm.minStock} onChange={e => setProductForm({...productForm, minStock:e.target.value})}/></div>
                </div>
                <button className="btn-primary modal-submit" type="submit">{editing ? "Save changes" : "Add product"}</button>
              </form>
            )}

            {modal === "sale" && (
              <form onSubmit={saveSale}>
                <label>Select product</label>
                <select required value={saleForm.productId} onChange={e => setSaleForm({...saleForm, productId:e.target.value})}>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} — {p.stock} in stock</option>)}
                </select>
                <label>Quantity sold</label>
                <input required type="number" min="1" step="1" value={saleForm.quantity} onChange={e => setSaleForm({...saleForm, quantity:e.target.value})}/>
                <label>Platform fee (₹)</label>
                <input type="number" min="0" step="0.01" value={saleForm.fee} onChange={e => setSaleForm({...saleForm, fee:e.target.value})}/>
                <button className="btn-primary modal-submit" type="submit">Save sale</button>
              </form>
            )}

            {modal === "expense" && (
              <form onSubmit={saveExpense}>
                <label>Expense description</label>
                <input required value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description:e.target.value})} placeholder="e.g. Delivery charges"/>
                <label>Amount (₹)</label>
                <input required type="number" min="0.01" step="0.01" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount:e.target.value})}/>
                <button className="btn-primary modal-submit" type="submit">Save expense</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
