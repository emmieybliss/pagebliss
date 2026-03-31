import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Editor, Frame, Element, useEditor, useNode } from '@craftjs/core';
import { ArrowLeft, Eye, Save, Globe, Smartphone, Monitor, Undo2, Redo2, Zap, CheckCircle2, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

// ── Craft.js Components ───────────────────

// Text element
const CraftText = ({ text, fontSize, fontWeight, color, textAlign, padding }) => {
  const { connectors: { connect, drag } } = useNode();
  return (
    <p ref={ref => connect(drag(ref))} style={{ fontSize, fontWeight, color, textAlign, padding, margin: 0, cursor: 'move', minHeight: 24 }}>
      {text}
    </p>
  );
};
CraftText.craft = {
  displayName: 'Text',
  props: { text: 'Click to edit this text', fontSize: '1rem', fontWeight: '400', color: '#1a1a2e', textAlign: 'left', padding: '4px 0' },
  related: { settings: TextSettings }
};

function TextSettings() {
  const { actions: { setProp }, text, fontSize, fontWeight, color, textAlign } = useNode(n => ({ ...n.data.props }));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SettingField label="Text">
        <textarea value={text} onChange={e => setProp(p => p.text = e.target.value)} rows={3} style={inputStyle} />
      </SettingField>
      <SettingField label="Font size">
        <input value={fontSize} onChange={e => setProp(p => p.fontSize = e.target.value)} style={inputStyle} />
      </SettingField>
      <SettingField label="Weight">
        <select value={fontWeight} onChange={e => setProp(p => p.fontWeight = e.target.value)} style={inputStyle}>
          {['300','400','500','600','700','800'].map(w => <option key={w} value={w}>{w}</option>)}
        </select>
      </SettingField>
      <SettingField label="Color">
        <input type="color" value={color} onChange={e => setProp(p => p.color = e.target.value)} style={{ ...inputStyle, height: 38, padding: 4 }} />
      </SettingField>
      <SettingField label="Align">
        <select value={textAlign} onChange={e => setProp(p => p.textAlign = e.target.value)} style={inputStyle}>
          {['left','center','right'].map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </SettingField>
    </div>
  );
}

// Heading element
const CraftHeading = ({ text, level, color, textAlign, padding }) => {
  const { connectors: { connect, drag } } = useNode();
  const Tag = `h${level}`;
  const sizes = { 1: '3rem', 2: '2.2rem', 3: '1.6rem', 4: '1.2rem' };
  return (
    <Tag ref={ref => connect(drag(ref))} style={{ color, textAlign, padding, margin: 0, fontSize: sizes[level], fontWeight: 700, cursor: 'move', minHeight: 32 }}>
      {text}
    </Tag>
  );
};
CraftHeading.craft = {
  displayName: 'Heading',
  props: { text: 'Your Headline Here', level: 1, color: '#0a0a1a', textAlign: 'center', padding: '8px 0' },
  related: { settings: HeadingSettings }
};

function HeadingSettings() {
  const { actions: { setProp }, text, level, color, textAlign } = useNode(n => ({ ...n.data.props }));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SettingField label="Text">
        <textarea value={text} onChange={e => setProp(p => p.text = e.target.value)} rows={2} style={inputStyle} />
      </SettingField>
      <SettingField label="Level">
        <select value={level} onChange={e => setProp(p => p.level = parseInt(e.target.value))} style={inputStyle}>
          {[1,2,3,4].map(l => <option key={l} value={l}>H{l}</option>)}
        </select>
      </SettingField>
      <SettingField label="Color">
        <input type="color" value={color} onChange={e => setProp(p => p.color = e.target.value)} style={{ ...inputStyle, height: 38, padding: 4 }} />
      </SettingField>
      <SettingField label="Align">
        <select value={textAlign} onChange={e => setProp(p => p.textAlign = e.target.value)} style={inputStyle}>
          {['left','center','right'].map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </SettingField>
    </div>
  );
}

// Button element
const CraftButton = ({ text, bgColor, textColor, size, borderRadius, fullWidth, url }) => {
  const { connectors: { connect, drag } } = useNode();
  const sizes = { sm: '8px 18px', md: '12px 28px', lg: '16px 40px' };
  return (
    <button ref={ref => connect(drag(ref))} style={{
      background: bgColor, color: textColor, border: 'none', borderRadius,
      padding: sizes[size], fontSize: size === 'lg' ? '1.1rem' : size === 'sm' ? '0.85rem' : '1rem',
      cursor: 'move', fontWeight: 600, display: 'inline-block', width: fullWidth ? '100%' : 'auto'
    }}>
      {text}
    </button>
  );
};
CraftButton.craft = {
  displayName: 'Button',
  props: { text: 'Get Started', bgColor: '#6c63ff', textColor: '#ffffff', size: 'md', borderRadius: '10px', fullWidth: false, url: '#' },
  related: { settings: ButtonSettings }
};

function ButtonSettings() {
  const { actions: { setProp }, text, bgColor, textColor, size, borderRadius, fullWidth } = useNode(n => ({ ...n.data.props }));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SettingField label="Label"><input value={text} onChange={e => setProp(p => p.text = e.target.value)} style={inputStyle} /></SettingField>
      <SettingField label="Background"><input type="color" value={bgColor} onChange={e => setProp(p => p.bgColor = e.target.value)} style={{ ...inputStyle, height: 38, padding: 4 }} /></SettingField>
      <SettingField label="Text color"><input type="color" value={textColor} onChange={e => setProp(p => p.textColor = e.target.value)} style={{ ...inputStyle, height: 38, padding: 4 }} /></SettingField>
      <SettingField label="Size">
        <select value={size} onChange={e => setProp(p => p.size = e.target.value)} style={inputStyle}>
          {['sm','md','lg'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </SettingField>
      <SettingField label="Radius"><input value={borderRadius} onChange={e => setProp(p => p.borderRadius = e.target.value)} style={inputStyle} /></SettingField>
      <SettingField label="Full width">
        <input type="checkbox" checked={fullWidth} onChange={e => setProp(p => p.fullWidth = e.target.checked)} />
      </SettingField>
    </div>
  );
}

// Section/Container
const CraftSection = ({ children, background, padding, maxWidth, textAlign }) => {
  const { connectors: { connect, drag } } = useNode();
  return (
    <section ref={ref => connect(drag(ref))} style={{ background, padding, textAlign, minHeight: 60 }}>
      <div style={{ maxWidth, margin: '0 auto' }}>{children}</div>
    </section>
  );
};
CraftSection.craft = {
  displayName: 'Section',
  props: { background: '#ffffff', padding: '60px 24px', maxWidth: '900px', textAlign: 'center' },
  rules: { canDrop: () => true },
  related: { settings: SectionSettings }
};

function SectionSettings() {
  const { actions: { setProp }, background, padding, maxWidth } = useNode(n => ({ ...n.data.props }));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SettingField label="Background"><input type="color" value={background} onChange={e => setProp(p => p.background = e.target.value)} style={{ ...inputStyle, height: 38, padding: 4 }} /></SettingField>
      <SettingField label="Padding"><input value={padding} onChange={e => setProp(p => p.padding = e.target.value)} style={inputStyle} /></SettingField>
      <SettingField label="Max width"><input value={maxWidth} onChange={e => setProp(p => p.maxWidth = e.target.value)} style={inputStyle} /></SettingField>
    </div>
  );
}

// Image element
const CraftImage = ({ src, alt, width, borderRadius }) => {
  const { connectors: { connect, drag } } = useNode();
  return (
    <img ref={ref => connect(drag(ref))} src={src || 'https://placehold.co/600x300/6c63ff/fff?text=Your+Image'} alt={alt}
      style={{ width, borderRadius, display: 'block', cursor: 'move', maxWidth: '100%' }} />
  );
};
CraftImage.craft = {
  displayName: 'Image',
  props: { src: '', alt: 'Image', width: '100%', borderRadius: '8px' },
  related: { settings: ImageSettings }
};
function ImageSettings() {
  const { actions: { setProp }, src, alt, width, borderRadius } = useNode(n => ({ ...n.data.props }));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SettingField label="Image URL"><input value={src} onChange={e => setProp(p => p.src = e.target.value)} placeholder="https://..." style={inputStyle} /></SettingField>
      <SettingField label="Alt text"><input value={alt} onChange={e => setProp(p => p.alt = e.target.value)} style={inputStyle} /></SettingField>
      <SettingField label="Width"><input value={width} onChange={e => setProp(p => p.width = e.target.value)} style={inputStyle} /></SettingField>
      <SettingField label="Radius"><input value={borderRadius} onChange={e => setProp(p => p.borderRadius = e.target.value)} style={inputStyle} /></SettingField>
    </div>
  );
}

// Divider
const CraftDivider = ({ color, margin }) => {
  const { connectors: { connect, drag } } = useNode();
  return <hr ref={ref => connect(drag(ref))} style={{ border: 'none', borderTop: `1px solid ${color}`, margin, cursor: 'move' }} />;
};
CraftDivider.craft = { displayName: 'Divider', props: { color: '#e0e0e0', margin: '24px 0' } };

// Spacer
const CraftSpacer = ({ height }) => {
  const { connectors: { connect, drag } } = useNode();
  return <div ref={ref => connect(drag(ref))} style={{ height, cursor: 'move', background: 'rgba(108,99,255,0.04)', border: '1px dashed rgba(108,99,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <span style={{ fontSize: '0.7rem', color: '#8888a8' }}>Spacer</span>
  </div>;
};
CraftSpacer.craft = { displayName: 'Spacer', props: { height: '48px' } };

// Form element
const CraftForm = ({ fields, buttonText, buttonColor }) => {
  const { connectors: { connect, drag } } = useNode();
  return (
    <div ref={ref => connect(drag(ref))} style={{ cursor: 'move' }}>
      {(fields || ['name','email','message']).map(f => (
        <div key={f} style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.88rem', fontWeight: 500, textTransform: 'capitalize' }}>{f}</label>
          {f === 'message'
            ? <textarea placeholder={`Your ${f}`} rows={4} style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #ddd', fontFamily: 'inherit', fontSize: '0.9rem', boxSizing: 'border-box' }} />
            : <input type={f === 'email' ? 'email' : 'text'} placeholder={`Your ${f}`} style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #ddd', fontFamily: 'inherit', fontSize: '0.9rem', boxSizing: 'border-box' }} />
          }
        </div>
      ))}
      <button style={{ background: buttonColor, color: '#fff', border: 'none', borderRadius: 8, padding: '12px 28px', fontWeight: 600, cursor: 'pointer', fontSize: '0.95rem' }}>
        {buttonText}
      </button>
    </div>
  );
};
CraftForm.craft = { displayName: 'Contact Form', props: { fields: ['name','email','message'], buttonText: 'Send Message', buttonColor: '#6c63ff' } };

// ── Toolbar ───────────────────────────────
function BuilderToolbar({ pageId, title, onSave, onPublish, saving, publishing, isPublished }) {
  const { actions, canUndo, canRedo } = useEditor((s, q) => ({
    canUndo: q.history.canUndo(),
    canRedo: q.history.canRedo()
  }));
  const navigate = useNavigate();
  const [viewport, setViewport] = useState('desktop');

  return (
    <div style={{
      height: 56, background: '#0d0d14', borderBottom: '1px solid rgba(255,255,255,0.07)',
      display: 'flex', alignItems: 'center', padding: '0 16px', gap: 12, flexShrink: 0
    }}>
      {/* Left */}
      <button onClick={() => navigate('/dashboard')} style={toolBtn}>
        <ArrowLeft size={16} />
      </button>
      <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.1)' }} />

      <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, fontSize: '0.9rem', color: '#f0f0f8', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {title}
      </span>

      {/* Center - viewport */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 4 }}>
        {[{ v: 'desktop', Icon: Monitor }, { v: 'mobile', Icon: Smartphone }].map(({ v, Icon }) => (
          <button key={v} onClick={() => setViewport(v)} style={{
            ...toolBtn,
            background: viewport === v ? 'rgba(108,99,255,0.2)' : 'transparent',
            color: viewport === v ? '#a89fff' : '#8888a8'
          }}>
            <Icon size={16} />
          </button>
        ))}
      </div>

      {/* Right */}
      <button onClick={() => actions.history.undo()} disabled={!canUndo} style={toolBtn} title="Undo"><Undo2 size={15} /></button>
      <button onClick={() => actions.history.redo()} disabled={!canRedo} style={toolBtn} title="Redo"><Redo2 size={15} /></button>

      <button onClick={onSave} disabled={saving} style={{
        display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px',
        background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 8, color: '#c0c0d8', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem'
      }}>
        {saving ? <Loader2 size={13} className="spin" /> : <Save size={13} />} Save
      </button>

      <button onClick={onPublish} disabled={publishing} style={{
        display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px',
        background: isPublished ? 'rgba(255,101,132,0.15)' : 'linear-gradient(135deg,#6c63ff,#8b7fff)',
        border: isPublished ? '1px solid rgba(255,101,132,0.3)' : 'none',
        borderRadius: 8, color: isPublished ? '#ff6584' : '#fff',
        cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600
      }}>
        {publishing ? <Loader2 size={13} className="spin" /> : <Globe size={13} />}
        {isPublished ? 'Unpublish' : 'Publish'}
      </button>
    </div>
  );
}

// ── Left Panel: Elements ──────────────────
const ELEMENTS = [
  { label: 'Heading', icon: '# ', type: 'heading' },
  { label: 'Text', icon: '¶', type: 'text' },
  { label: 'Button', icon: '⬜', type: 'button' },
  { label: 'Image', icon: '🖼', type: 'image' },
  { label: 'Section', icon: '▭', type: 'section' },
  { label: 'Form', icon: '✉', type: 'form' },
  { label: 'Divider', icon: '—', type: 'divider' },
  { label: 'Spacer', icon: '↕', type: 'spacer' },
];

function ElementPanel() {
  const { connectors } = useEditor();
  const componentMap = {
    heading: <CraftHeading />,
    text: <CraftText />,
    button: <CraftButton />,
    image: <CraftImage />,
    section: <Element is={CraftSection} canvas><CraftHeading text="Section Heading" /><CraftText text="Section content goes here" /></Element>,
    form: <CraftForm />,
    divider: <CraftDivider />,
    spacer: <CraftSpacer />
  };

  return (
    <div style={{ width: 200, background: '#0d0d14', borderRight: '1px solid rgba(255,255,255,0.06)', padding: 16, overflowY: 'auto' }}>
      <div style={{ fontSize: '0.7rem', color: '#8888a8', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 14 }}>Elements</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {ELEMENTS.map(({ label, icon, type }) => (
          <div key={type} ref={ref => connectors.create(ref, componentMap[type])} style={{
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 8, padding: '12px 8px', textAlign: 'center', cursor: 'grab',
            fontSize: '0.72rem', color: '#c0c0d8', userSelect: 'none',
            transition: 'background 0.15s'
          }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(108,99,255,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
          >
            <div style={{ fontSize: '1.2rem', marginBottom: 4 }}>{icon}</div>
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Right Panel: Settings ─────────────────
function SettingsPanel() {
  const { selected, isEnabled } = useEditor((state) => {
    const [nodeId] = state.events.selected;
    if (nodeId) {
      const node = state.nodes[nodeId];
      return { selected: { id: nodeId, name: node.data.displayName, settings: node.data.related?.settings } };
    }
    return { selected: null };
  });

  return (
    <div style={{ width: 220, background: '#0d0d14', borderLeft: '1px solid rgba(255,255,255,0.06)', padding: 16, overflowY: 'auto' }}>
      <div style={{ fontSize: '0.7rem', color: '#8888a8', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 14 }}>
        {selected ? selected.name : 'Properties'}
      </div>
      {selected?.settings
        ? <selected.settings />
        : <p style={{ fontSize: '0.82rem', color: '#8888a8' }}>Click an element to edit its properties.</p>
      }
    </div>
  );
}

// ── Shared Helpers ────────────────────────
function SettingField({ label, children }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.72rem', color: '#8888a8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 7, padding: '8px 10px', color: '#f0f0f8', fontSize: '0.82rem',
  fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box'
};

const toolBtn = {
  background: 'transparent', border: '1px solid transparent', borderRadius: 7,
  color: '#8888a8', cursor: 'pointer', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center'
};

// ── Main Builder Page ─────────────────────
export default function BuilderPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [saved, setSaved] = useState(false);
  const autoSaveTimer = useRef(null);

  const { data: page, isLoading } = useQuery({
    queryKey: ['page', pageId],
    queryFn: () => api.get(`/pages/${pageId}`).then(r => r.data)
  });

  const savePage = async (serializedContent) => {
    setSaving(true);
    try {
      await api.patch(`/pages/${pageId}`, { content: { craftjs: serializedContent } });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (_) { toast.error('Failed to save'); }
    setSaving(false);
  };

  const publishPage = async () => {
    setPublishing(true);
    try {
      const res = await api.post(`/pages/${pageId}/publish`, { publish: !page?.published });
      toast.success(res.data.published ? `Page is live! ${res.data.public_url}` : 'Page unpublished');
      // Refetch
      window.location.reload();
    } catch (_) { toast.error('Publish failed'); }
    setPublishing(false);
  };

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0a0a0f' }}>
      <Loader2 size={32} color="#6c63ff" className="spin" />
    </div>
  );

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#0a0a0f', fontFamily: "'DM Sans', sans-serif" }}>
      <Editor
        resolver={{ CraftText, CraftHeading, CraftButton, CraftSection, CraftImage, CraftDivider, CraftSpacer, CraftForm }}
        onRender={({ render }) => render}
      >
        {/* Inner wrapper that has access to useEditor */}
        <BuilderInner
          page={page} pageId={pageId} saving={saving} publishing={publishing} saved={saved}
          onSave={savePage} onPublish={publishPage}
        />
      </Editor>

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .craft-region:empty::after { content: 'Drop elements here'; display: flex; align-items: center; justify-content: center; height: 120px; color: #8888a8; font-size: 0.85rem; border: 2px dashed rgba(255,255,255,0.1); border-radius: 8px; }
      `}</style>
    </div>
  );
}

function BuilderInner({ page, pageId, saving, publishing, saved, onSave, onPublish }) {
  const { query } = useEditor();

  const handleSave = () => {
    const json = query.serialize();
    onSave(json);
  };

  return (
    <>
      <BuilderToolbar
        pageId={pageId} title={page?.title || 'Untitled'}
        onSave={handleSave} onPublish={onPublish}
        saving={saving} publishing={publishing} isPublished={page?.published}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <ElementPanel />

        {/* Canvas */}
        <div style={{ flex: 1, overflow: 'auto', background: '#1a1a26', display: 'flex', justifyContent: 'center', padding: '32px 24px' }}>
          {saved && (
            <div style={{ position: 'fixed', top: 70, right: 24, background: '#12121a', border: '1px solid rgba(67,233,123,0.3)', borderRadius: 10, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, color: '#43e97b', fontSize: '0.85rem', zIndex: 200 }}>
              <CheckCircle2 size={15} /> Saved
            </div>
          )}
          <div style={{ width: '100%', maxWidth: 820, background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.4)' }}>
            <Frame>
              <Element is={CraftSection} canvas background="#0a0a1a" padding="80px 40px">
                <CraftHeading text="Your Amazing Product" color="#ffffff" textAlign="center" />
                <CraftText text="The best way to launch your business online. Start free, scale fast." color="rgba(255,255,255,0.7)" textAlign="center" fontSize="1.1rem" padding="16px 0" />
                <div style={{ textAlign: 'center', paddingTop: 8 }}>
                  <CraftButton text="Get Started Free" bgColor="#6c63ff" size="lg" />
                </div>
              </Element>
              <Element is={CraftSection} canvas background="#ffffff" padding="60px 40px">
                <CraftHeading text="Why Choose Us" level={2} textAlign="center" color="#0a0a1a" />
                <CraftText text="We help African entrepreneurs build beautiful landing pages that convert visitors into customers." textAlign="center" color="#555577" padding="12px 0 32px" />
              </Element>
              <Element is={CraftSection} canvas background="#f8f8ff" padding="60px 40px">
                <CraftHeading text="Get in Touch" level={2} textAlign="center" color="#0a0a1a" />
                <CraftForm />
              </Element>
            </Frame>
          </div>
        </div>

        <SettingsPanel />
      </div>
    </>
  );
}
