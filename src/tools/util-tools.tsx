'use client';

import { useEffect, useState } from 'react';
import { CopyButton, ErrorNote } from '@/components/tool-ui';
import { cssHsl, cssRgb, hexToRgb, hslToRgb, luminance, rgbToHex, rgbToHsl, type RGB } from '@/lib/color';
import { downloadText } from '@/lib/download';
import { formatNumber } from '@/lib/format';
import { generatePassword, strengthLabel, type PasswordOptions } from '@/lib/password';
import { convertUnit, unitCategories } from '@/lib/units';

export function QrCodeTool() {
  const [text, setText] = useState('https://kitbin.vercel.app');
  const [size, setSize] = useState(280);
  const [margin, setMargin] = useState(2);
  const [level, setLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [foreground, setForeground] = useState('#1a1814');
  const [background, setBackground] = useState('#ffffff');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const value = text.trim();
    if (!value) {
      setDataUrl(null);
      setSvg(null);
      setError(null);
      return;
    }
    (async () => {
      try {
        const mod = await import('qrcode');
        const QR = mod.default ?? mod;
        const options = {
          errorCorrectionLevel: level,
          margin,
          width: size,
          color: { dark: foreground, light: background },
        };
        const url = await QR.toDataURL(value, options);
        const markup = await QR.toString(value, { ...options, type: 'svg' });
        if (!live) return;
        setDataUrl(url);
        setSvg(markup);
        setError(null);
      } catch (reason) {
        if (!live) return;
        setError(reason instanceof Error ? reason.message : 'Could not build that QR code.');
        setDataUrl(null);
        setSvg(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [text, size, margin, level, foreground, background]);

  return (
    <div className="stack">
      <label className="field">
        Content
        <textarea className="short" aria-label="Content" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="row">
        <label className="field">
          Size {size}px
          <input type="range" min={128} max={512} step={8} value={size} aria-label="Size" onChange={(event) => setSize(Number(event.target.value))} />
        </label>
        <label className="field">
          Margin {margin}
          <input type="range" min={0} max={8} step={1} value={margin} aria-label="Margin" onChange={(event) => setMargin(Number(event.target.value))} />
        </label>
        <label className="field">
          Error correction
          <select aria-label="Error correction" value={level} onChange={(event) => setLevel(event.target.value as 'L' | 'M' | 'Q' | 'H')}>
            <option value="L">L</option>
            <option value="M">M</option>
            <option value="Q">Q</option>
            <option value="H">H</option>
          </select>
        </label>
        <label className="field">
          Foreground
          <input type="color" aria-label="Foreground" value={foreground} onChange={(event) => setForeground(event.target.value)} />
        </label>
        <label className="field">
          Background
          <input type="color" aria-label="Background" value={background} onChange={(event) => setBackground(event.target.value)} />
        </label>
      </div>
      <ErrorNote message={error} />
      {dataUrl ? (
        <div className="qr-frame">
          <img src={dataUrl} alt="QR code preview" />
        </div>
      ) : null}
      <div className="actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!dataUrl}
          onClick={() => {
            if (!dataUrl) return;
            const anchor = document.createElement('a');
            anchor.href = dataUrl;
            anchor.download = 'qr-code.png';
            anchor.click();
          }}
        >
          Download PNG
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!svg}
          onClick={() => svg && downloadText('qr-code.svg', svg, 'image/svg+xml')}
        >
          Download SVG
        </button>
      </div>
    </div>
  );
}

export function PasswordGenerator() {
  const [options, setOptions] = useState<PasswordOptions>({
    length: 20,
    lower: true,
    upper: true,
    digits: true,
    symbols: true,
    avoidAmbiguous: true,
  });
  const [password, setPassword] = useState('');
  const [bits, setBits] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function refresh(next = options) {
    try {
      const result = generatePassword(next);
      setPassword(result.password);
      setBits(result.bits);
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not generate a password.');
    }
  }

  useEffect(() => {
    refresh(options);
    // Refresh when the options change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  function toggle(key: 'lower' | 'upper' | 'digits' | 'symbols') {
    setOptions((current) => {
      const next = { ...current, [key]: !current[key] };
      if (!next.lower && !next.upper && !next.digits && !next.symbols) return current;
      return next;
    });
  }

  return (
    <div className="stack">
      <label className="field">
        Length {options.length}
        <input
          type="range"
          min={4}
          max={64}
          value={options.length}
          aria-label="Length"
          onChange={(event) => setOptions((current) => ({ ...current, length: Number(event.target.value) }))}
        />
      </label>
      <label className="check"><input type="checkbox" checked={options.lower} onChange={() => toggle('lower')} /> Lowercase</label>
      <label className="check"><input type="checkbox" checked={options.upper} onChange={() => toggle('upper')} /> Uppercase</label>
      <label className="check"><input type="checkbox" checked={options.digits} onChange={() => toggle('digits')} /> Numbers</label>
      <label className="check"><input type="checkbox" checked={options.symbols} onChange={() => toggle('symbols')} /> Symbols</label>
      <label className="check">
        <input type="checkbox" checked={options.avoidAmbiguous} onChange={(event) => setOptions((current) => ({ ...current, avoidAmbiguous: event.target.checked }))} />
        Avoid ambiguous characters
      </label>
      <ErrorNote message={error} />
      <p className="pass" aria-label="Password">{password}</p>
      <p className="note">{strengthLabel(bits)} · about {Math.round(bits)} bits</p>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={() => refresh()}>Generate</button>
        <CopyButton value={password} label="Copy password" />
      </div>
    </div>
  );
}

export function UnitConverter() {
  const [categoryId, setCategoryId] = useState(unitCategories[0].id);
  const category = unitCategories.find((item) => item.id === categoryId) ?? unitCategories[0];
  const [fromUnit, setFromUnit] = useState(category.units[0].id);
  const [toUnit, setToUnit] = useState(category.units[1]?.id ?? category.units[0].id);
  const [fromValue, setFromValue] = useState('1');
  const [toValue, setToValue] = useState(() => formatNumber(convertUnit(category.id, category.units[0].id, category.units[1].id, 1)));

  function writeFrom(value: string, source = fromUnit, target = toUnit, cat = categoryId) {
    setFromValue(value);
    if (value.trim() === '') {
      setToValue('');
      return;
    }
    const number = Number(value);
    if (!Number.isFinite(number)) return;
    setToValue(formatNumber(convertUnit(cat, source, target, number)));
  }

  function writeTo(value: string) {
    setToValue(value);
    if (value.trim() === '') {
      setFromValue('');
      return;
    }
    const number = Number(value);
    if (!Number.isFinite(number)) return;
    setFromValue(formatNumber(convertUnit(categoryId, toUnit, fromUnit, number)));
  }

  return (
    <div className="stack">
      <label className="field">
        Category
        <select
          aria-label="Category"
          value={categoryId}
          onChange={(event) => {
            const next = unitCategories.find((item) => item.id === event.target.value) ?? unitCategories[0];
            const source = next.units[0].id;
            const target = next.units[1]?.id ?? source;
            setCategoryId(next.id);
            setFromUnit(source);
            setToUnit(target);
            writeFrom(fromValue || '1', source, target, next.id);
          }}
        >
          {unitCategories.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
      </label>
      <div className="split">
        <div className="panel stack">
          <label className="field">
            From
            <select aria-label="From" value={fromUnit} onChange={(event) => { setFromUnit(event.target.value); writeFrom(fromValue, event.target.value, toUnit); }}>
              {category.units.map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
            </select>
          </label>
          <label className="field">
            Value
            <input aria-label="From value" inputMode="decimal" value={fromValue} onChange={(event) => writeFrom(event.target.value)} />
          </label>
        </div>
        <div className="panel stack">
          <label className="field">
            To
            <select aria-label="To" value={toUnit} onChange={(event) => { setToUnit(event.target.value); writeFrom(fromValue, fromUnit, event.target.value); }}>
              {category.units.map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
            </select>
          </label>
          <label className="field">
            Value
            <input aria-label="To value" inputMode="decimal" value={toValue} onChange={(event) => writeTo(event.target.value)} />
          </label>
        </div>
      </div>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          setFromUnit(toUnit);
          setToUnit(fromUnit);
          setFromValue(toValue);
          setToValue(fromValue);
        }}
      >
        Swap
      </button>
      {fromValue && toValue ? <p className="note">{fromValue} {fromUnit} = {toValue} {toUnit}</p> : null}
    </div>
  );
}

export function ColorConverter() {
  const [rgb, setRgb] = useState<RGB>({ r: 12, g: 110, b: 98 });
  const [hexDraft, setHexDraft] = useState('#0c6e62');
  const hex = rgbToHex(rgb);
  const hsl = rgbToHsl(rgb);
  const text = luminance(rgb) > 0.45 ? '#1a1814' : '#ffffff';

  function update(next: RGB) {
    const safe = { r: clamp(next.r), g: clamp(next.g), b: clamp(next.b) };
    setRgb(safe);
    setHexDraft(rgbToHex(safe));
  }

  const classic = `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`;

  return (
    <div className="stack">
      <div className="swatch" style={{ background: hex, color: text }}>
        {hex}
      </div>
      <div className="row">
        <label className="field">
          Pick
          <input type="color" aria-label="Pick" value={hex} onChange={(event) => {
            const next = hexToRgb(event.target.value);
            if (next) update(next);
          }} />
        </label>
        <label className="field">
          HEX
          <input aria-label="HEX" value={hexDraft} onChange={(event) => {
            setHexDraft(event.target.value);
            const next = hexToRgb(event.target.value);
            if (next) setRgb(next);
          }} />
        </label>
      </div>
      <div className="row">
        {(['r', 'g', 'b'] as const).map((key) => (
          <label className="field" key={key}>
            {key.toUpperCase()} {Math.round(rgb[key])}
            <input type="range" min={0} max={255} aria-label={key.toUpperCase()} value={Math.round(rgb[key])} onChange={(event) => update({ ...rgb, [key]: Number(event.target.value) })} />
          </label>
        ))}
      </div>
      <div className="row">
        <label className="field">
          H {Math.round(hsl.h)}
          <input type="range" min={0} max={360} aria-label="H" value={Math.round(hsl.h)} onChange={(event) => update(hslToRgb(Number(event.target.value), hsl.s, hsl.l))} />
        </label>
        <label className="field">
          S {Math.round(hsl.s)}%
          <input type="range" min={0} max={100} aria-label="S" value={Math.round(hsl.s)} onChange={(event) => update(hslToRgb(hsl.h, Number(event.target.value), hsl.l))} />
        </label>
        <label className="field">
          L {Math.round(hsl.l)}%
          <input type="range" min={0} max={100} aria-label="L" value={Math.round(hsl.l)} onChange={(event) => update(hslToRgb(hsl.h, hsl.s, Number(event.target.value)))} />
        </label>
      </div>
      <dl className="stats">
        <div><dt>HEX</dt><dd>{hex}</dd></div>
        <div><dt>RGB</dt><dd>{cssRgb(rgb)}</dd></div>
        <div><dt>HSL</dt><dd>{cssHsl(hsl.h, hsl.s, hsl.l)}</dd></div>
      </dl>
      <div className="actions">
        <CopyButton value={hex} label="Copy HEX" />
        <CopyButton value={cssRgb(rgb)} label="Copy RGB" />
        <CopyButton value={classic} label="Copy HSL" />
      </div>
    </div>
  );
}

function clamp(value: number) {
  return Math.max(0, Math.min(255, value));
}
