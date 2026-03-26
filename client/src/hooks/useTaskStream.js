import { useState, useEffect, useRef } from 'react';

/**
 * Subscribe to SSE task stream. Returns { text, finalOutput, status, isStreaming }
 */
export function useTaskStream(taskId, enabled = true) {
  const [text, setText] = useState('');
  const [finalOutput, setFinalOutput] = useState(null);
  const [status, setStatus] = useState('idle');
  const esRef = useRef(null);

  useEffect(() => {
    if (!taskId || !enabled) return;

    setStatus('connecting');
    const es = new EventSource(`/api/tasks/${taskId}/stream`);
    esRef.current = es;

    es.onopen = () => setStatus('streaming');

    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'text') {
          setText((prev) => prev + msg.content);
        } else if (msg.type === 'final') {
          setFinalOutput(msg.structured);
          setStatus('complete');
        } else if (msg.type === 'done') {
          setStatus(msg.status || 'complete');
          es.close();
        } else if (msg.type === 'error') {
          setStatus('error');
        }
      } catch {
        // ignore
      }
    };

    es.onerror = () => {
      setStatus('error');
      es.close();
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [taskId, enabled]);

  return {
    text,
    finalOutput,
    status,
    isStreaming: status === 'streaming' || status === 'connecting',
  };
}
