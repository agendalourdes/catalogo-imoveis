import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  Home, Building2, Archive, History, LockKeyhole, Plus, Search, MapPin,
  Ruler, BedDouble, Bath, Car, Waves, Sun, Pencil, Trash2, X, ExternalLink,
  LogOut, ImagePlus, ChevronRight, Menu
} from "lucide-react";
import "./style.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const ADMIN_EMAIL = "thagcs404@gmail.com";
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const starter = {
  id: "demo-001", code: "001", title: "Casa no Villas Park 1", type: "Casa", street_address: "", postal_code: "",
  neighborhood: "Villas Park 1", city: "Vespasiano", state: "MG",
  price: 1900000, built_area: 278, lot_area: 0, bedrooms: 3, bathrooms: 5, parking: 6,
  features: ["Piscina", "Energia solar"], details: "",
  commercial_conditions: "", owner_info: "", drive_url: "", status: "active",
  image_url: "/casa-villas-park.webp", created_at: new Date().toISOString()
};

function money(v) {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function parsePriceInput(value) {
  const raw = String(value ?? "").trim().replace(/R\$\s?/i, "").replace(/\s/g, "");
  if (!raw) return 0;
  // Com vírgula: formato brasileiro completo, por exemplo 2.200.000,00.
  // Sem vírgula: pontos são separadores de milhar, ou seja, 2200000 = R$ 2.200.000.
  const normalized = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : raw.replace(/\./g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
}
function App() {
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState("active");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [quickEditing, setQuickEditing] = useState(null);
  const [session, setSession] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const configured = !!supabase;
  const isAdmin = session?.user?.email?.toLowerCase() === ADMIN_EMAIL;

  useEffect(() => {
    if (!configured) { setNotice("O catálogo está temporariamente indisponível. A configuração do banco de dados precisa ser verificada."); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((event, s) => { setSession(s); if (event === "PASSWORD_RECOVERY") { setLoginOpen(false); setRecoveryOpen(true); setNotice(""); } });
    loadItems();
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadItems() {
    const { data, error } = await supabase.from("properties").select("*").order("code", { ascending: true });
    if (error) { setNotice("Não foi possível carregar os imóveis: " + error.message); return; }
    setItems(data || []);

  }

  const visible = useMemo(() => items.filter(x =>
    x.status === tab && [x.title, x.street_address, x.postal_code, x.neighborhood, x.city, x.code].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [items, tab, query]);

  async function signIn(e) {
    e.preventDefault(); setBusy(true); setNotice("");
    if (!configured) { setNotice("Configure o Supabase seguindo o README antes de ativar a administração."); setBusy(false); return; }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setNotice("Não foi possível entrar. Confira seu e-mail e senha.");
    } else if (data.user?.email?.toLowerCase() !== ADMIN_EMAIL) {
      await supabase.auth.signOut();
      setNotice("Este e-mail não tem autorização para administrar o catálogo.");
    } else {
      setLoginOpen(false); setEmail(""); setPassword("");
      setNotice("");
    }
  }
  async function sendPasswordRecovery() {
    if (!email) { setNotice("Digite primeiro o e-mail autorizado para receber o link de recuperação."); return; }
    setBusy(true); setNotice("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setBusy(false);
    setNotice(error ? "Não foi possível enviar o e-mail de recuperação. Verifique a configuração do acesso." : "Se esse e-mail estiver cadastrado, você receberá um link para criar uma nova senha. Confira também o spam.");
  }
  async function saveNewPassword(e) {
    e.preventDefault(); setBusy(true); setNotice("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (error) setNotice("Não foi possível salvar a nova senha. Tente novamente.");
    else { setRecoveryOpen(false); setNewPassword(""); setNotice("Senha atualizada! Agora toque em Administração / Meu acesso para entrar."); }
  }
  async function signOut() { await supabase.auth.signOut(); setSession(null); setEditing(null); }
  async function saveProperty(form, file) {
    if (!isAdmin) { setNotice("Apenas o administrador autorizado pode cadastrar ou editar imóveis."); return; }
    setBusy(true); setNotice("");
    try {
      let image_url = form.image_url || "";
      if (file && configured) {
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
        const path = `${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("property-photos").upload(path, file, { upsert: false });
        if (upErr) throw new Error("Não foi possível enviar a foto: " + upErr.message);
        image_url = supabase.storage.from("property-photos").getPublicUrl(path).data.publicUrl;
      } else if (file && !configured) {
        image_url = URL.createObjectURL(file);
      }
      const payload = {
        ...form, code: String(form.code || "").trim(), image_url, price: parsePriceInput(form.price),
        built_area: Number(form.built_area || 0), lot_area: Number(form.lot_area || 0), bedrooms: Number(form.bedrooms || 0),
        bathrooms: Number(form.bathrooms || 0), parking: Number(form.parking || 0),
        features: (form.features_text || "").split(/[\n,]+/).map(s => s.trim()).filter(Boolean)
      };
      delete payload.features_text;
      // Em novos cadastros, deixar o banco gerar apenas o identificador interno.
      if (!form.id) delete payload.id;
      if (!configured) {
        const next = form.id ? items.map(x => x.id === form.id ? { ...payload, id: form.id } : x) : [...items, { ...payload, id: crypto.randomUUID(), code: String(items.length + 1).padStart(3, "0"), created_at: new Date().toISOString() }];
        setItems(next); setEditing(null); setNotice("Prévia salva neste navegador. Configure o Supabase para salvar e compartilhar os dados online."); return;
      }
      const { error } = form.id
        ? await supabase.from("properties").update(payload).eq("id", form.id)
        : await supabase.from("properties").insert(payload);
      if (error) throw new Error(error.message);
      setEditing(null);
      await loadItems();
      setNotice("Imóvel salvo com sucesso.");
    } catch (err) {
      console.error("Erro ao salvar imóvel:", err);
      setNotice("Não foi possível concluir o cadastro. " + (err?.message || "Verifique sua conexão e tente novamente."));
    } finally {
      setBusy(false);
    }
  }
  async function saveQuickEdit(form) {
    setBusy(true); setNotice("");
    try {
      const payload = {
        price: parsePriceInput(form.price),
        built_area: Number(form.built_area || 0),
        lot_area: Number(form.lot_area || 0),
        bedrooms: Number(form.bedrooms || 0),
        bathrooms: Number(form.bathrooms || 0),
        parking: Number(form.parking || 0),
        details: form.details || "",
        features: (form.features_text || "").split(/[\n,]+/).map(x => x.trim()).filter(Boolean),
        commercial_conditions: form.commercial_conditions || "",
        owner_info: form.owner_info || "",
        status: form.status === "inactive" ? "inactive" : "active"
      };
      if (!Number.isFinite(payload.price)) throw new Error("Confira o valor do imóvel.");
      if (!configured) {
        const next = items.map(x => x.id === form.id ? { ...x, ...payload } : x);
        setItems(next);
        if (selected?.id === form.id) setSelected({ ...selected, ...payload });
        setQuickEditing(null);
        setNotice("Informações atualizadas nesta prévia.");
        return;
      }
      const { data, error } = await supabase.from("properties").update(payload).eq("id", form.id).select("*").single();
      if (error) throw new Error(error.message);
      setItems(items.map(x => x.id === form.id ? data : x));
      if (selected?.id === form.id) setSelected(data);
      setQuickEditing(null);
      setNotice("Informações do imóvel salvas com sucesso.");
    } catch (err) {
      console.error("Erro ao salvar edição simples:", err);
      setNotice("Não foi possível salvar. " + (err?.message || "Verifique sua conexão e tente novamente."));
    } finally {
      setBusy(false);
    }
  }
  async function changeStatus(item, status) {
    if (!isAdmin) { setNotice("Apenas o administrador autorizado pode alterar imóveis."); return; }
    if (!configured) { setItems(items.map(x => x.id === item.id ? { ...x, status } : x)); return; }
    const { error } = await supabase.from("properties").update({ status }).eq("id", item.id);
    if (error) setNotice(error.message); else loadItems();
  }
  async function deleteItem(item) {
    if (!isAdmin) { setNotice("Apenas o administrador autorizado pode excluir imóveis."); return; }
    if (!confirm(`Excluir ${item.title}? Essa ação não poderá ser desfeita.`)) return;
    if (!configured) { setItems(items.filter(x => x.id !== item.id)); setSelected(null); return; }
    const { error } = await supabase.from("properties").delete().eq("id", item.id);
    if (error) setNotice(error.message); else { setSelected(null); loadItems(); }
  }

  const activeCount = items.filter(x => x.status === "active").length;
  const inactiveCount = items.filter(x => x.status === "inactive").length;

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
      <div className="brand"><div className="brand-logo-frame"><img src="https://imoveis-azevedo.vercel.app/logo-azevedo.svg" alt="Imóveis Azevedo" onError={e => { e.currentTarget.style.display = "none"; }}/></div><div className="brand-caption"><b>IMÓVEIS AZEVEDO</b><span>EXCELÊNCIA EM CADA ESCOLHA</span></div></div>
      <div className="nav-label">MENU PRINCIPAL</div>
      <button className={`nav-item ${tab === "active" ? "selected" : ""}`} onClick={() => {setTab("active");setSelected(null);setMenuOpen(false)}}><Home size={18}/> Imóveis ativos <span className="nav-count">{activeCount}</span></button>
      <button className={`nav-item ${tab === "inactive" ? "selected" : ""}`} onClick={() => {setTab("inactive");setSelected(null);setMenuOpen(false)}}><History size={18}/> Histórico de imóveis <span className="nav-count">{inactiveCount}</span></button>
      <div className="sidebar-bottom">
        {isAdmin && <div className="admin-state">Administração desbloqueada</div>}
        <button className="nav-item admin-link" onClick={() => isAdmin ? signOut() : setLoginOpen(true)}>
          {isAdmin ? <LogOut size={18}/> : <LockKeyhole size={18}/> }
          {isAdmin ? "Sair da administração" : "Administração / Meu acesso"}
        </button>
        <small>CATÁLOGO DE CONSULTA</small>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="mobile-menu" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
        <div><span className="eyebrow">PORTFÓLIO IMOBILIÁRIO</span><h1>{selected ? "Detalhes do imóvel" : tab === "active" ? "Imóveis disponíveis" : "Histórico de imóveis"}</h1></div>
        <div className="top-actions">
          {isAdmin && <button className="primary-btn" onClick={() => { const nextCode = String(Math.max(0, ...items.map(x => Number.parseInt(x.code, 10) || 0)) + 1).padStart(3, "0"); setEditing({ code: nextCode }); }}><Plus size={17}/> Novo imóvel</button>}
          {isAdmin && <button className="avatar" title="Administração">A</button>}
        </div>
      </header>

      {!selected ? <>
        <section className="list-head">
          <div><h2>{tab === "active" ? "Portfólio ativo" : "Histórico de imóveis"}</h2><p>{tab === "active" ? "Consulte os imóveis disponíveis." : "Imóveis que não estão mais disponíveis."}</p><span className="total-count">{items.length} imóveis cadastrados no catálogo</span></div>
          <div className="search"><Search size={17}/><input list="property-suggestions" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por imóvel, condomínio, endereço ou cidade"/><datalist id="property-suggestions">{[...new Set(items.flatMap(x=>[x.title,x.neighborhood,x.city,x.street_address].filter(Boolean)))].map(v=><option key={v} value={v}/>)}</datalist></div>
        </section>
        {notice && <div className="notice">{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
        <section className="property-grid">
          {visible.map(item => <article className="property-card" key={item.id} onClick={() => setSelected(item)}>
            <div className="photo-wrap"><img src={item.image_url || "/placeholder.svg"} onError={e => e.currentTarget.src="/placeholder.svg"} alt={item.title}/><span className="code">IMÓVEL {item.code}</span><span className={`status ${item.status}`}>{item.status === "active" ? "ATIVO" : "INATIVO"}</span></div>
            <div className="property-info"><div className="type">{item.type || "Imóvel"}</div><h3>{item.title}</h3><p className="location"><MapPin size={14}/>{item.neighborhood} • {item.city}/{item.state}</p>{item.street_address && <p className="street">{item.street_address}</p>}<strong className="price">{money(item.price)}</strong><div className="mini-specs">{item.built_area > 0 && <span><Ruler size={13}/>{item.built_area} m² construídos</span>}{item.lot_area > 0 && <span><Ruler size={13}/>{item.lot_area} m² de lote</span>}{item.bedrooms > 0 && <span><BedDouble size={13}/>{item.bedrooms} quartos</span>}{item.bathrooms > 0 && <span><Bath size={13}/>{item.bathrooms} banheiros</span>}{item.parking > 0 && <span><Car size={13}/>{item.parking} vagas</span>}</div>{(item.features || []).length > 0 && <div className="card-features">{item.features.slice(0,6).map(f => <span key={f}>✦ {f}</span>)}</div>}<div className="card-foot"><span>Ver detalhes</span><ChevronRight size={17}/></div></div>
          </article>)}
          {!visible.length && <div className="empty"><Building2 size={34}/><b>Nenhum imóvel encontrado</b><span>Quando houver novos cadastros, eles aparecerão aqui.</span></div>}
        </section>
      </> : <section className="detail-page">
        <button className="back-link" onClick={() => setSelected(null)}>← Voltar aos imóveis</button>
        <div className="detail-hero"><img src={selected.image_url || "/placeholder.svg"} onError={e => e.currentTarget.src="/placeholder.svg"} alt={selected.title}/><div><span className="eyebrow">IMÓVEL {selected.code}</span><h2>{selected.title}</h2><p><MapPin size={16}/>{[selected.street_address, selected.neighborhood, `${selected.city}/${selected.state}`].filter(Boolean).join(" • ")}</p><strong>{money(selected.price)}</strong><span className={`status ${selected.status}`}>{selected.status === "active" ? "ATIVO" : "INATIVO"}</span></div></div>
        <div className="detail-columns"><div className="detail-box"><h3>Detalhes do imóvel</h3><p>{selected.details || "Nenhum detalhe adicional informado."}</p><h3>Condições comerciais</h3><p>{selected.commercial_conditions || "Condições comerciais não informadas."}</p><div className="feature-list">{(selected.features || []).map(f => <span key={f}>{f}</span>)}</div><details className="owner-details detail-owner"><summary>Dados do proprietário / parcerias</summary><p>{selected.owner_info || "Nenhuma informação cadastrada."}</p></details></div><aside className="detail-box side-box"><h3>Documentos e links</h3>{selected.drive_url ? <a className="drive-link" href={selected.drive_url} target="_blank" rel="noreferrer">Abrir pasta no Google Drive <ExternalLink size={15}/></a> : <p>Link do Drive ainda não cadastrado.</p>}<div className="quick-tools"><button className="outline-btn" onClick={() => setQuickEditing(selected)}><Pencil size={16}/> Editar informações</button></div>{isAdmin && <div className="admin-tools"><button className="outline-btn" onClick={() => setEditing(selected)}><Pencil size={16}/> Editar cadastro completo</button><button className="outline-btn" onClick={() => changeStatus(selected, selected.status === "active" ? "inactive" : "active")}>{selected.status === "active" ? "Mover para inativos" : "Reativar imóvel"}</button><button className="danger-btn" onClick={() => deleteItem(selected)}><Trash2 size={16}/> Excluir cadastro</button></div>}</aside></div>
      </section>}
      <footer><strong>IMÓVEIS AZEVEDO</strong><span>•</span> Excelência em cada escolha</footer>
    </main>

    {loginOpen && <div className="modal-backdrop" onClick={() => setLoginOpen(false)}><form className="modal login-modal" onSubmit={signIn} onClick={e => e.stopPropagation()}><button type="button" className="close" onClick={() => setLoginOpen(false)}><X/></button><div className="modal-icon"><LockKeyhole/></div><h2>Administração</h2><p>Acesso restrito aos responsáveis pelo catálogo.</p><label>E-mail<input type="email" required value={email} onChange={e => setEmail(e.target.value)}/></label><label>Senha<input type="password" required value={password} onChange={e => setPassword(e.target.value)}/></label><button className="primary-btn full" disabled={busy}>{busy ? "Entrando..." : "Entrar"}</button><button type="button" className="text-btn" onClick={sendPasswordRecovery} disabled={busy}>Esqueci minha senha</button>{notice && <div className="notice">{notice}</div>}</form></div>}
    {recoveryOpen && <div className="modal-backdrop"><form className="modal login-modal" onSubmit={saveNewPassword}><div className="modal-icon"><LockKeyhole/></div><h2>Crie uma nova senha</h2><p>Escolha uma senha nova para administrar o catálogo.</p><label>Nova senha<input type="password" minLength="6" required value={newPassword} onChange={e => setNewPassword(e.target.value)}/></label><button className="primary-btn full" disabled={busy}>{busy ? "Salvando..." : "Salvar nova senha"}</button>{notice && <div className="notice">{notice}</div>}</form></div>}

    {quickEditing && <QuickEditForm initial={quickEditing} busy={busy} notice={notice} onClose={() => setQuickEditing(null)} onSave={saveQuickEdit}/>}
    {editing && <PropertyForm initial={editing} busy={busy} notice={notice} onClose={() => setEditing(null)} onSave={saveProperty}/>}
  </div>;
}

function PropertyForm({ initial, busy, notice, onClose, onSave }) {
  const [form, setForm] = useState({
    id: initial.id || null, code: initial.code || "", title: initial.title || "",
    type: initial.type || "Casa", street_address: initial.street_address || "", postal_code: initial.postal_code || "", neighborhood: initial.neighborhood || "",
    city: initial.city || "", state: "MG", price: initial.price ? money(initial.price).replace(/^R\$\s?/, "") : "",
    built_area: initial.built_area || "", lot_area: initial.lot_area || "", bedrooms: initial.bedrooms || "",
    bathrooms: initial.bathrooms || "", parking: initial.parking || "",
    status: initial.status || "active", details: initial.details || "",
    commercial_conditions: initial.commercial_conditions || "", owner_info: initial.owner_info || "", drive_url: initial.drive_url || "",
    image_url: initial.image_url || "", features_text: (initial.features || []).join("\n")
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initial.image_url || "");
  const [cepLoading, setCepLoading] = useState(false);
  const [cepMessage, setCepMessage] = useState("");
  const set = (k,v) => setForm(p => ({...p,[k]:v}));
  async function lookupCep(value) {
    const cep = String(value || "").replace(/\D/g, "");
    if (cep.length !== 8) return;
    setCepLoading(true); setCepMessage("");
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();
      if (data.erro) { setCepMessage("CEP não encontrado. Você pode preencher o endereço manualmente."); return; }
      setForm(p => ({
        ...p,
        street_address: [data.logradouro, p.street_address.match(/,\\s*.+$/)?.[0]?.replace(/^,\s*/, "")].filter(Boolean).join(", ") || p.street_address,
        neighborhood: p.neighborhood || data.bairro || "",
        city: data.localidade || p.city,
        state: "MG"
      }));
      setCepMessage("Endereço preenchido pelo CEP. Confira e complete o número, se necessário.");
    } catch { setCepMessage("Não consegui consultar o CEP agora. Você pode preencher o endereço manualmente."); }
    finally { setCepLoading(false); }
  }
  function submit(e) { e.preventDefault(); onSave({...form, state:"MG"}, file); }
  return <div className="modal-backdrop"><form className="modal property-modal glass-property-modal" onSubmit={submit}>
    <button type="button" className="close" onClick={onClose}><X/></button>
    <span className="eyebrow">ÁREA ADMINISTRATIVA</span>
    <h2>{form.id ? "Editar imóvel" : "Cadastrar novo imóvel"}</h2>
    <p className="form-intro">Preencha só o essencial. Os campos de endereço e informações extras são opcionais.</p>
    <div className="form-grid">
      <label>Código do imóvel <span className="auto-badge">AUTOMÁTICO</span><input value={form.code} readOnly aria-readonly="true"/></label>
      <label>Tipo<select value={form.type} onChange={e=>set("type",e.target.value)}>{["Casa","Lote","Apartamento","Cobertura","Loja","Sala comercial","Terreno","Outro"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="wide">Nome para exibição<input required value={form.title} onChange={e=>set("title",e.target.value)} placeholder="Ex.: Serra Morena"/></label>
      <label className="wide upload-label"><ImagePlus size={18}/> Foto principal<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];setFile(f);if(f)setPreview(URL.createObjectURL(f));}}/>{preview && <img className="upload-preview" src={preview} alt="Prévia da foto"/>}</label>
      <label>Condomínio / bairro<input value={form.neighborhood} onChange={e=>set("neighborhood",e.target.value)} placeholder="Ex.: Serra Morena"/></label>
      <label>Situação<select value={form.status} onChange={e=>set("status",e.target.value)}><option value="active">Ativo</option><option value="inactive">Inativo</option></select></label>
      <label>Valor de venda (R$)<input type="text" inputMode="decimal" value={form.price} onChange={e=>set("price",e.target.value)} placeholder="Ex.: 1.600.000,00"/></label>
      <label>Área construída (m²)<input type="number" min="0" value={form.built_area} onChange={e=>set("built_area",e.target.value)} placeholder="Opcional"/></label><label>Área total do lote (m²)<input type="number" min="0" value={form.lot_area} onChange={e=>set("lot_area",e.target.value)} placeholder="Opcional"/></label>
      <label>Quartos<input type="number" min="0" value={form.bedrooms} onChange={e=>set("bedrooms",e.target.value)} placeholder="Opcional"/></label>
      <label>Banheiros<input type="number" min="0" value={form.bathrooms} onChange={e=>set("bathrooms",e.target.value)} placeholder="Opcional"/></label>
      <label>Vagas de garagem<input type="number" min="0" value={form.parking} onChange={e=>set("parking",e.target.value)} placeholder="Opcional"/></label>
      <label className="wide">Detalhes do imóvel<textarea rows="3" value={form.details} onChange={e=>set("details",e.target.value)} placeholder="Descreva os detalhes principais do imóvel"/></label>
      <label className="wide">Diferenciais <small>Escreva um por linha — não precisa separar por vírgulas.</small><textarea rows="4" value={form.features_text} onChange={e=>set("features_text",e.target.value)} placeholder={"Piscina com borda infinita\\nEnergia solar\\nÁgua quente nos banheiros e cozinha"}/></label>
      <details className="advanced-fields wide">
        <summary>Endereço e outras informações (opcional)</summary>
        <div className="form-grid advanced-grid">
          <label>CEP<input inputMode="numeric" maxLength="9" value={form.postal_code} onChange={e=>set("postal_code",e.target.value.replace(/[^0-9-]/g,"").slice(0,9))} onBlur={e=>lookupCep(e.target.value)} placeholder="00000-000"/><small>{cepLoading ? "Consultando CEP..." : "Ao informar o CEP, tento preencher rua e cidade automaticamente."}</small></label>
          <label>Rua e número<input value={form.street_address} onChange={e=>set("street_address",e.target.value)} placeholder="Rua, número e complemento"/></label>
          <label className="wide">Cidade<input value={form.city} onChange={e=>set("city",e.target.value)} placeholder="Ex.: Vespasiano"/></label>
          {cepMessage && <p className="cep-message wide">{cepMessage}</p>}
          <label className="wide">Condições especiais<textarea rows="3" value={form.commercial_conditions} onChange={e=>set("commercial_conditions",e.target.value)} placeholder="Financiamento, permuta, prazo e outras condições..."/></label>
          <label className="wide">Dados do proprietário / parcerias<textarea rows="3" value={form.owner_info} onChange={e=>set("owner_info",e.target.value)} placeholder="Nome, telefone, parceria e observações"/></label>
          <label className="wide">Link da pasta do Google Drive<input type="url" value={form.drive_url} onChange={e=>set("drive_url",e.target.value)} placeholder="https://drive.google.com/..."/></label>
        </div>
      </details>
    </div>
    {notice && <div className="notice" role="alert">{notice}</div>}
    <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Cancelar</button><button className="primary-btn" disabled={busy}>{busy ? "Salvando..." : "Salvar imóvel"}</button></div>
  </form></div>;
}

function QuickEditForm({ initial, busy, notice, onClose, onSave }) {
  const [form, setForm] = useState({
    id: initial.id,
    price: initial.price ? money(initial.price).replace(/^R\$\s?/, "") : "",
    built_area: initial.built_area || "",
    lot_area: initial.lot_area || "",
    bedrooms: initial.bedrooms || "",
    bathrooms: initial.bathrooms || "",
    parking: initial.parking || "",
    features_text: (initial.features || []).join("\n"),
    details: initial.details || "",
    commercial_conditions: initial.commercial_conditions || "",
    owner_info: initial.owner_info || "",
    status: initial.status || "active"
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  function submit(e) { e.preventDefault(); onSave(form); }
  return <div className="modal-backdrop" onClick={onClose}><form className="modal property-modal glass-property-modal quick-edit-modal" onSubmit={submit} onClick={e => e.stopPropagation()}>
    <button type="button" className="close" onClick={onClose}><X/></button>
    <span className="eyebrow">EDIÇÃO SIMPLES</span>
    <h2>Editar imóvel</h2>
    <p className="form-intro">{initial.title} — altere somente as informações principais.</p>
    <div className="form-grid">
      <label>Valor de venda (R$)<input type="text" inputMode="decimal" value={form.price} onChange={e=>set("price",e.target.value)} placeholder="Ex.: 1.600.000,00"/></label>
      <label>Situação<select value={form.status} onChange={e=>set("status",e.target.value)}><option value="active">Ativo</option><option value="inactive">Inativo</option></select></label>
      <label>Área construída (m²)<input type="number" min="0" step="any" value={form.built_area} onChange={e=>set("built_area",e.target.value)}/></label><label>Área total do lote (m²)<input type="number" min="0" step="any" value={form.lot_area} onChange={e=>set("lot_area",e.target.value)}/></label>
      <label>Quartos<input type="number" min="0" value={form.bedrooms} onChange={e=>set("bedrooms",e.target.value)}/></label>
      <label>Banheiros<input type="number" min="0" value={form.bathrooms} onChange={e=>set("bathrooms",e.target.value)}/></label>
      <label>Vagas<input type="number" min="0" value={form.parking} onChange={e=>set("parking",e.target.value)}/></label>
      <label className="wide">Diferenciais que aparecem no card <small>Um por linha, ex.: Aquecimento solar</small><textarea rows="3" value={form.features_text} onChange={e=>set("features_text",e.target.value)} placeholder={"Aquecimento solar\nPiscina aquecida"}/></label><label className="wide">Detalhes do imóvel<textarea rows="4" value={form.details} onChange={e=>set("details",e.target.value)} placeholder="Descreva os detalhes principais do imóvel"/></label>
      <label className="wide">Condições especiais<textarea rows="3" value={form.commercial_conditions} onChange={e=>set("commercial_conditions",e.target.value)} placeholder="Financiamento, permuta, prazo e outras condições..."/></label>
      <label className="wide">Dados do proprietário / parcerias<textarea rows="4" value={form.owner_info} onChange={e=>set("owner_info",e.target.value)} placeholder="Nome, telefone, parceria e observações"/></label>
    </div>
    {notice && <div className="notice" role="alert">{notice}</div>}
    <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Cancelar</button><button className="primary-btn" disabled={busy}>{busy ? "Salvando..." : "Salvar alterações"}</button></div>
  </form></div>;
}
createRoot(document.getElementById("root")).render(<App/>);
