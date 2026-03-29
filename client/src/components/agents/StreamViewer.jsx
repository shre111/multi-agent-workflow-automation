import { useRef, useEffect, useState } from 'react';
import { useTaskStream } from '../../hooks/useTaskStream.js';
import ReactMarkdown from 'react-markdown';

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={handleCopy}
      className="btn-ghost btn-sm"
      style={{ fontSize: 11, padding: '4px 10px' }}
    >
      {copied ? '✓ Copied' : '⎘ Copy'}
    </button>
  );
}

function DownloadButton({ filename, content }) {
  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <button
      onClick={handleDownload}
      className="btn-ghost btn-sm"
      style={{ fontSize: 11, padding: '4px 10px' }}
    >
      ↓ Download
    </button>
  );
}

export function StreamViewer({ taskId, taskStatus }) {
  const { text, finalOutput, status, isStreaming } = useTaskStream(
    taskId,
    taskStatus === 'running' || taskStatus === 'completed'
  );
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [text]);

  // If task is done, show the structured final output nicely
  if (finalOutput && (status === 'complete' || taskStatus === 'completed')) {
    return <FinalOutputView output={finalOutput} rawText={text} />;
  }

  // Show streaming text
  return (
    <div>
      {isStreaming && (
        <div style={{ fontSize: 12, color: '#3b82f6', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="spinner" style={{ width: 10, height: 10, borderWidth: 1.5 }} />
          Agent is generating...
        </div>
      )}
      <div className="stream-output" ref={scrollRef}>
        {text || (taskStatus === 'pending' ? 'Waiting to start...' : 'No output yet')}
        {isStreaming && <span className="stream-cursor" />}
      </div>
      {text && !isStreaming && (
        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
          <CopyButton text={text} />
        </div>
      )}
    </div>
  );
}

function FinalOutputView({ output, rawText }) {
  if (!output) return null;

  // Determine which agent produced this based on output shape
  if (output.final_document || output.verdict) {
    // Reviewer output
    return <ReviewerOutput output={output} />;
  }
  if (output.body) {
    // Writer output
    return <WriterOutput output={output} />;
  }
  if (output.key_findings) {
    // Researcher output
    return <ResearcherOutput output={output} />;
  }

  // Generic JSON output
  return (
    <pre style={{ background: '#0a0f1e', padding: 16, borderRadius: 8, fontSize: 12, overflow: 'auto' }}>
      {JSON.stringify(output, null, 2)}
    </pre>
  );
}

function ResearcherOutput({ output }) {
  return (
    <div>
      <h3 style={{ fontSize: 16, marginBottom: 12, color: '#a5f3fc' }}>📊 Research Findings</h3>
      <div className="card" style={{ marginBottom: 12 }}>
        <strong style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 6 }}>SUMMARY</strong>
        <p style={{ fontSize: 14, lineHeight: 1.7 }}>{output.summary}</p>
      </div>
      <div className="card" style={{ marginBottom: 12 }}>
        <strong style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 8 }}>KEY FINDINGS</strong>
        <ul style={{ paddingLeft: 20 }}>
          {(output.key_findings || []).map((f, i) => (
            <li key={i} style={{ marginBottom: 6, fontSize: 14, lineHeight: 1.6 }}>{f}</li>
          ))}
        </ul>
      </div>
      <div className="card">
        <strong style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 8 }}>SUGGESTED OUTLINE</strong>
        <ol style={{ paddingLeft: 20 }}>
          {(output.outline_suggestion || []).map((s, i) => (
            <li key={i} style={{ marginBottom: 4, fontSize: 14 }}>{s}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function WriterOutput({ output }) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, color: '#c4b5fd', flex: 1 }}>✍️ {output.title}</h3>
        {output.word_count && (
          <span style={{ fontSize: 12, color: '#64748b' }}>{output.word_count} words</span>
        )}
        <CopyButton text={output.body || ''} />
        <DownloadButton filename={`${(output.title || 'document').replace(/[^a-z0-9]/gi, '_')}.md`} content={output.body || ''} />
      </div>
      <div className="markdown-body card">
        <ReactMarkdown>{output.body}</ReactMarkdown>
      </div>
    </div>
  );
}

function ReviewerOutput({ output }) {
  const verdictColor = {
    approved: '#10b981', approved_with_revisions: '#10b981', needs_revision: '#f59e0b',
  }[output.verdict] || '#94a3b8';

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center' }}>
        <h3 style={{ fontSize: 16, color: '#f9a8d4' }}>🔍 Review Complete</h3>
        <span style={{ color: verdictColor, fontWeight: 600, fontSize: 14 }}>
          {output.verdict?.replace(/_/g, ' ').toUpperCase()}
        </span>
        {output.scores?.overall && (
          <span style={{ fontSize: 14, color: '#94a3b8' }}>Score: {output.scores.overall}/10</span>
        )}
      </div>

      {output.feedback?.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <strong style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 10 }}>FEEDBACK</strong>
          {output.feedback.map((f, i) => (
            <div key={i} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: i < output.feedback.length - 1 ? '1px solid #1e293b' : 'none' }}>
              {f.section && <div style={{ fontSize: 12, color: '#6366f1', marginBottom: 3 }}>{f.section}</div>}
              <div style={{ fontSize: 13, color: '#f1f5f9', marginBottom: 3 }}>{f.issue}</div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>→ {f.suggestion}</div>
            </div>
          ))}
        </div>
      )}

      {output.final_document && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <strong style={{ fontSize: 13, color: '#94a3b8', flex: 1 }}>FINAL DOCUMENT</strong>
            <CopyButton text={output.final_document} />
            <DownloadButton filename="final_document.md" content={output.final_document} />
          </div>
          <div className="markdown-body card">
            <ReactMarkdown>{output.final_document}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
