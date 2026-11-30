import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { changeticketstatus, getTicketById } from '../service/ticketService'
import { useAuth } from '../context/AuthContext'
import './Ticket.css'
import { GetMessages, SendMessage } from '../service/messageService'

function Ticket() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [status, setStatus] = useState('');
  const [attachments, setAttachments] = useState([]);

  // Mock conversation data (will be replaced with real API later)
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    getTicketById(id)
      .then(data => {
        setTicket(data);
        setStatus(data.status);
      })
      .catch(error => console.log(error))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
  GetMessages(id)
    .then(data => setMessages(data))
    .catch(error => console.log(error));
}, [id]);

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle file selection from the attach button
  function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    addAttachments(files);
    e.target.value = '';
  }

  // Handle paste event on textarea (for pasting images)
  function handlePaste(e) {
    const items = e.clipboardData?.items;
    if (!items) return;

    const files = [];
    for (const item of items) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }

    if (files.length > 0) {
      e.preventDefault();
      addAttachments(files);
    }
  }

  // Add files to attachments with preview URLs
  function addAttachments(files) {
    const newAttachments = files.map(file => ({
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }));
    setAttachments(prev => [...prev, ...newAttachments]);
  }

  // Remove an attachment before sending
  function removeAttachment(index) {
    setAttachments(prev => {
      const removed = prev[index];
      if (removed.preview) URL.revokeObjectURL(removed.preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  // Get a readable file size
  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // Get icon for file type
  function getFileIcon(type) {
    if (type.startsWith('image/')) return '🖼️';
    if (type === 'application/pdf') return '📄';
    if (type.includes('word') || type.includes('document')) return '📝';
    if (type.includes('sheet') || type.includes('excel')) return '📊';
    return '📎';
  }

  async function handleSendReply() {
    if (!replyText.trim() && attachments.length === 0) return;
    const rawFiles = attachments.map(a => a.file);
    await SendMessage(replyText,user.id,id,rawFiles);
    setReplyText('')
    setAttachments([]);
    GetMessages(id).then(data => setMessages(data));
  }

  function handleStatusChange(newStatus) {
    changeticketstatus(id,newStatus)
    setStatus(newStatus);
  }

  // Handle Enter key to send (Shift+Enter for new line)
  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendReply();
    }
  }

  if (loading) return <main className="content"><p>Loading...</p></main>;
  if (!ticket) return <main className="content"><p>Ticket not found.</p></main>;

  return (
    <main className="content">
      <button className="back-btn" onClick={() => navigate('/tickets')}>← Back to Tickets</button>

      <div className="ticket-detail">
        {/* Ticket Info Section */}
        <div className="ticket-info-card">
          <div className="ticket-header-row">
            <h2>{ticket.title}</h2>
            <span className={`status-badge status-${status}`}>{status}</span>
          </div>

          <div className="ticket-meta">
            <div className="meta-item">
              <span className="meta-label">Ticket ID</span>
              <span className="meta-value">#{ticket.id}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Priority</span>
              <span className={`priority-badge priority-${ticket.priority}`}>{ticket.priority}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Created By</span>
              <span className="meta-value">{ticket.CreatedBy}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Assigned To</span>
              <span className="meta-value">{ticket.AssignedBy || 'Not assigned'}</span>
            </div>
          </div>

          {ticket.description && (
            <div className="ticket-description">
              <h4>Description</h4>
              <p>{ticket.description}</p>
            </div>
          )}

          {/* Status Change — for SUPPORT_AGENT and ADMIN */}
          {(user.role === 'SUPPORT_AGENT' || user.role === 'ADMIN') && (
            <div className="status-change">
              <h4>Change Status</h4>
              <div className="status-buttons">
                <button
                  className={`status-btn ${status === 'OPEN' ? 'active' : ''}`}
                  onClick={() => handleStatusChange('OPEN')}
                >Open</button>
                <button
                  className={`status-btn ${status === 'IN_PROGRESS' ? 'active' : ''}`}
                  onClick={() => handleStatusChange('IN_PROGRESS')}
                >In Progress</button>
                <button
                  className={`status-btn ${status === 'RESOLVED' ? 'active' : ''}`}
                  onClick={() => handleStatusChange('RESOLVED')}
                >Resolved</button>
                <button
                  className={`status-btn ${status === 'CLOSED' ? 'active' : ''}`}
                  onClick={() => handleStatusChange('CLOSED')}
                >Closed</button>
              </div>
            </div>
          )}
        </div>

        {/* Conversation Section */}
        <div className="conversation-card">
          <h3>Conversation</h3>

          <div className="messages">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`message ${msg.sender === user.id ? 'message-mine' : 'message-other'}`}
              >
                <div className="message-header">
                  <span className="message-sender">{msg.sender}</span>
                  <span className="message-time">{msg.timestamp}</span>
                </div>
                {msg.message && <div className="message-text">{msg.message}</div>}

                {/* Show attachments in message */}
                {msg.files && msg.files.length > 0 && (
                  <div className="message-attachments">
                    {msg.files.map((att, i) => {
                      const fileUrl = `http://localhost:8080/uploads/${encodeURIComponent(att.filename)}`;
                      const isImage = att.filename.match(/\.(png|jpg|jpeg|gif|webp)$/i);
                      return (
                        <div key={i} className="message-attachment">
                          {isImage ? (
                            <img src={fileUrl} alt={att.filename} className="attachment-image" />
                          ) : (
                            <a href={fileUrl} className="attachment-file" target="_blank" rel="noreferrer">
                              <span className="attachment-icon">📎</span>
                              <span className="attachment-name">{att.filename}</span>
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Attachment Previews */}
          {attachments.length > 0 && (
            <div className="attachment-preview-bar">
              {attachments.map((att, index) => (
                <div key={index} className="attachment-preview-item">
                  {att.preview ? (
                    <img src={att.preview} alt={att.name} className="attachment-thumb" />
                  ) : (
                    <div className="attachment-file-icon">
                      <span>{getFileIcon(att.type)}</span>
                    </div>
                  )}
                  <div className="attachment-info">
                    <span className="attachment-name">{att.name}</span>
                    <span className="attachment-size">{formatFileSize(att.size)}</span>
                  </div>
                  <button className="attachment-remove" onClick={() => removeAttachment(index)}>✕</button>
                </div>
              ))}
            </div>
          )}

          {/* Reply Box */}
          <div className="reply-box">
            <div className="reply-input-row">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={handleKeyDown}
                placeholder="Type your reply... (paste images with Ctrl+V)"
                rows={3}
              />
            </div>
            <div className="reply-actions">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                multiple
                style={{ display: 'none' }}
              />
              <button className="attach-btn" onClick={() => fileInputRef.current.click()}>
                📎 Attach File
              </button>
              <button
                className="send-btn"
                onClick={handleSendReply}
                disabled={!replyText.trim() && attachments.length === 0}
              >
                Send Reply
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Ticket;
