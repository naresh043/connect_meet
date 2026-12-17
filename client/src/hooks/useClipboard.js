import { useCallback, useEffect, useRef, useState } from "react";

const useClipboard = (resetDelay = 2000) => {
  const [copiedKey, setCopiedKey] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    async (text, key = "default") => {
      if (!text) return false;

      const markCopied = () => {
        setCopiedKey(key);
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        timerRef.current = setTimeout(() => {
          setCopiedKey(null);
        }, resetDelay);
      };

      try {
        await navigator.clipboard.writeText(text);
        markCopied();
        return true;
      } catch {
        try {
          const textarea = document.createElement("textarea");
          textarea.value = text;
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          textarea.style.pointerEvents = "none";
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          const success = document.execCommand("copy");
          document.body.removeChild(textarea);
          if (success) {
            markCopied();
          }
          return success;
        } catch {
          return false;
        }
      }
    },
    [resetDelay],
  );

  return {
    copiedKey,
    isCopied: (key = "default") => copiedKey === key,
    copy,
  };
};

export default useClipboard;
