import AssetForgeWordmark from "../Brand/AssetForgeWordmark";
import { useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../ThemeContext";
import { DB_KEY, SESSION_KEY, normalizeBrand, readBrands, roles, seed } from "./demoStore";
import "../Pages/Auth/Auth.css";
import "./DemoApp.css";

const blank = { name: "", category: "", description: "", users: "", revenue: "" };
function nextBrandId(brands) {
  const ids = new Set(brands.map(brand => brand.id));
  let number = brands.length + 1;
  while (ids.has(`demo-brand-${number}`)) number += 1;
  return `demo-brand-${number}`;
}

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

function Entry({ enter, register }) {
  const [role, setRole] = useState("seller");
  return (
    <main className="af-auth">
      <section className="af-story" aria-labelledby="demo-intro">
        <AssetForgeWordmark />
        <div className="af-story-content">
          <h1 id="demo-intro">One place to organize and showcase your digital brands.</h1>
          <div className="af-feature"><span aria-hidden="true">✓</span><div><h2>Workspace dashboard</h2><p>Explore a sample brand catalog as a seller or buyer.</p></div></div>
        </div>
        <footer>© 2026 Omega Technologies</footer>
      </section>
      <section className="af-entry" aria-labelledby="demo-heading">
        <div className="af-entry-card">
          <div className="af-entry-topline">
            <AssetForgeWordmark />
            <ThemeToggle iconOnly />
          </div>
          <p className="demo-label">AssetForge demo preview</p>
          <h2 id="demo-heading">{register ? "Create a demo workspace" : "Welcome to AssetForge"}</h2>
          <p className="af-caption">No real account or credentials needed. Use fictional data only.</p>
          <form className="af-form" onSubmit={event => { event.preventDefault(); enter(role); }}>
            <label htmlFor="demo-role">Demo role</label>
            <select id="demo-role" value={role} onChange={event => setRole(event.target.value)}>
              <option value="seller">Seller</option><option value="buyer">Buyer</option>
            </select>
            <button className="af-action" type="submit">{register ? "Create demo workspace" : "Enter demo"}</button>
          </form>
          <div className="af-divider"><span>PLACEHOLDER CONNECTORS</span></div>
          <div className="af-providers" aria-label="Unavailable social sign-in providers">
            {["Google", "GitHub", "Microsoft"].map(name => <button key={name} type="button" disabled>{name}</button>)}
          </div>
          <p className="af-provider-status">TriSend and social sign-in are not connected. No data is sent.</p>
          <p className="af-switch">{register ? <Link to="/login">Back to demo sign-in</Link> : <Link to="/register">Try demo registration</Link>}</p>
        </div>
      </section>
    </main>
  );
}

function BrandForm({ initial, save, cancel }) {
  const [fields, setFields] = useState(initial ?? blank);
  const [error, setError] = useState("");
  const input = (key, label, type = "text") => (
    <label>{label}
      <input required type={type} min={type === "number" ? 0 : undefined} maxLength={type === "text" ? 80 : undefined}
        value={fields[key]} onChange={event => setFields({ ...fields, [key]: event.target.value })} />
    </label>
  );
  return (
    <form className="demo-form" aria-label={initial ? "Edit brand" : "Add brand"} onSubmit={event => {
      event.preventDefault();
      setError("");
      try { save(fields); } catch (err) { setError(err.message); }
    }}>
      <h2>{initial ? "Edit brand" : "Add a sample brand"}</h2>
      {input("name", "Brand name")}{input("category", "Category")}
      <label>Description<textarea required maxLength={300} value={fields.description}
        onChange={event => setFields({ ...fields, description: event.target.value })} /></label>
      {input("users", "Users", "number")}{input("revenue", "Annual revenue (₹)", "number")}
      {error && <p role="alert">{error}</p>}
      <div className="demo-actions"><button type="submit">Save brand</button><button type="button" onClick={cancel}>Cancel</button></div>
    </form>
  );
}

function Workspace({ role, leave }) {
  const [brands, setBrands] = useState(() => readBrands(window.localStorage));
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [message, setMessage] = useState("");
  const [storageError, setStorageError] = useState("");
  const seller = role === "seller";
  const displayed = useMemo(() => brands
    .filter(brand => [brand.name, brand.category].some(value => value.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : b[sort] - a[sort]), [brands, search, sort]);

  const update = list => {
    try {
      window.localStorage.setItem(DB_KEY, JSON.stringify(list));
    } catch {
      setStorageError("Browser storage is unavailable. Changes will last only until you reload.");
    }
    setBrands(list);
  };

  return (
    <main className="demo-workspace">
      <header className="demo-header">
        <div><AssetForgeWordmark /><p className="demo-label demo-workspace-label">Demo preview</p><h1>Brand workspace</h1><p>Viewing as a {role}. All data is fictional and stays in this browser.</p></div>
        <button type="button" onClick={leave}>Sign out of demo</button>
      </header>
      <section aria-label="Connector status" className="demo-connectors">
        <span>Database: <strong>browser fixture</strong></span>
        <span>TriSend and social providers: <strong>not connected</strong></span>
        <span>Payments and messaging: <strong>not connected</strong></span>
      </section>
      <div className="demo-toolbar">
        <label>Search brands<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <label>Sort by<select value={sort} onChange={event => setSort(event.target.value)}>
          <option value="name">Name</option><option value="users">Most users</option><option value="revenue">Highest revenue</option>
        </select></label>
        {seller && <>
          <button type="button" onClick={() => { setForm({ id: null }); setMessage(""); }}>Add brand</button>
          <button type="button" onClick={() => setConfirmation({ reset: true })}>Reset sample data</button>
        </>}
      </div>
      {message && <p role="status">{message}</p>}
      {storageError && <p role="alert">{storageError}</p>}
      {form && seller && <BrandForm key={form.id ?? "new"} initial={form.id ? brands.find(brand => brand.id === form.id) : null}
        cancel={() => setForm(null)} save={fields => {
          const candidate = normalizeBrand(fields, brands, form.id ?? nextBrandId(brands));
          update(form.id ? brands.map(brand => brand.id === form.id ? candidate : brand) : [...brands, candidate]);
          setMessage(form.id ? "Sample brand updated." : "Sample brand added.");
          setSelected(null);
          setForm(null);
        }} />}
      {confirmation && seller && (
        <section className="demo-form" aria-label="Confirm sample data change">
          <h2>{confirmation.reset ? "Reset sample data?" : `Delete ${confirmation.brand.name}?`}</h2>
          <p>{confirmation.reset ? "This removes your browser’s changes and restores the original sample brands." : "This removes the brand from this browser’s demo data."}</p>
          <div className="demo-actions">
            <button type="button" onClick={() => {
              update(confirmation.reset ? seed.map(brand => ({ ...brand })) : brands.filter(brand => brand.id !== confirmation.brand.id));
              if (confirmation.reset) { setSearch(""); setSort("name"); }
              setMessage(confirmation.reset ? "Sample data restored." : "Sample brand deleted.");
              setSelected(null); setForm(null); setConfirmation(null);
            }}>{confirmation.reset ? "Confirm reset" : "Confirm delete"}</button>
            <button type="button" onClick={() => setConfirmation(null)}>Cancel</button>
          </div>
        </section>
      )}
      {selected && <section className="demo-form" aria-label="Brand details">
        <h2>{selected.name}</h2><p>{selected.category}</p><p>{selected.description}</p>
        {!seller && <button type="button" onClick={() => setMessage("Sample inquiry recorded for this session. Nothing was sent.")}>Simulate inquiry</button>}
        <button type="button" onClick={() => setSelected(null)}>Close details</button>
      </section>}
      <section aria-labelledby="catalog-title">
        <h2 id="catalog-title">Brand catalog</h2><p>{displayed.length} {displayed.length === 1 ? "brand" : "brands"}</p>
        {displayed.length === 0 ? <p>No brands match your search.</p> : <div className="demo-table-wrap">
          <table>
            <thead><tr><th scope="col">Brand</th><th scope="col">Category</th><th scope="col">Users</th><th scope="col">Annual revenue</th>{seller && <th scope="col">Actions</th>}</tr></thead>
            <tbody>{displayed.map(brand => <tr key={brand.id}>
              <th scope="row"><button type="button" onClick={() => { setMessage(""); setSelected(brand); }}>{brand.name}</button></th>
              <td>{brand.category}</td><td>{brand.users.toLocaleString("en-IN")}</td><td>{rupees.format(brand.revenue)}</td>
              {seller && <td><div className="demo-actions">
                <button type="button" aria-label={`Edit ${brand.name}`} onClick={() => setForm({ id: brand.id })}>Edit</button>
                <button type="button" aria-label={`Delete ${brand.name}`} onClick={() => setConfirmation({ brand })}>Delete</button>
              </div></td>}
            </tr>)}</tbody>
          </table>
        </div>}
      </section>
    </main>
  );
}

export default function DemoApp() {
  const navigate = useNavigate();
  const [role, setRole] = useState(() => {
    try {
      const current = window.sessionStorage.getItem(SESSION_KEY);
      return roles.includes(current) ? current : null;
    } catch { return null; }
  });
  const enter = next => {
    if (!roles.includes(next)) return;
    try { window.sessionStorage.setItem(SESSION_KEY, next); } catch {}
    setRole(next);
    navigate("/", { replace: true });
  };
  const leave = () => {
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch {}
    setRole(null);
    navigate("/login", { replace: true });
  };

  return (
    <Routes>
      <Route path="/" element={role ? <>
        <div className="theme-toolbar"><ThemeToggle /></div>
        <Workspace key={role} role={role} leave={leave} />
      </> : <Navigate to="/login" replace />} />
      <Route path="/login" element={role ? <Navigate to="/" replace /> : <Entry key="login" enter={enter} />} />
      <Route path="/register" element={role ? <Navigate to="/" replace /> : <Entry key="register" enter={enter} register />} />
      <Route path="*" element={<Navigate to={role ? "/" : "/login"} replace />} />
    </Routes>
  );
}
