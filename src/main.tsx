import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safe JSON.stringify override to prevent third-party script crashes (like Vturb player integrations)
// caused by stringification of circular objects or HTMLElement refs (e.g. renderOptions.host, __reactFiber, etc.)
if (typeof window !== "undefined") {
  const originalStringify = JSON.stringify;
  JSON.stringify = function (value: any, replacer?: any, space?: any) {
    const seen = new WeakSet();
    
    function safeReplacer(key: string, val: any) {
      if (typeof replacer === 'function') {
        val = replacer(key, val);
      }
      
      if (val && typeof val === "object") {
        if (typeof HTMLElement !== 'undefined' && val instanceof HTMLElement) {
          return "[HTMLElement]";
        }
        if (typeof val.nodeType === "number" && typeof val.nodeName === "string") {
          return "[HTMLElement]";
        }
        if (seen.has(val)) {
          return "[Circular]";
        }
        seen.add(val);
      }
      return val;
    }

    try {
      if (Array.isArray(replacer)) {
        const cleaned = copyWithoutCircular(value, seen, replacer);
        return originalStringify(cleaned, undefined, space);
      }
      return originalStringify(value, safeReplacer, space);
    } catch (err) {
      try {
        const errMsg = err instanceof Error ? err.message : String(err);
        return originalStringify({ error: "serialization_error", message: errMsg });
      } catch {
        return '{"error":"serialization_failed"}';
      }
    }
  };

  function copyWithoutCircular(obj: any, seen: WeakSet<any>, allowedKeys: Array<string | number>): any {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }
    if (typeof HTMLElement !== 'undefined' && obj instanceof HTMLElement) {
      return "[HTMLElement]";
    }
    if (typeof obj.nodeType === 'number' && typeof obj.nodeName === 'string') {
      return "[HTMLElement]";
    }
    if (seen.has(obj)) {
      return "[Circular]";
    }
    seen.add(obj);

    if (Array.isArray(obj)) {
      return obj.map(item => copyWithoutCircular(item, seen, allowedKeys));
    }

    const copy: any = {};
    for (const key of allowedKeys) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        copy[key] = copyWithoutCircular(obj[key], seen, allowedKeys);
      }
    }
    return copy;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

