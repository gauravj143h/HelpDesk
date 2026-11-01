import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getTicketById } from '../service/ticketService'
import { useAuth } from '../context/AuthContext'
import './Ticket.css'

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
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'jaddu@company.com',
      role: 'USER',
      text: 'I am facing this issue since morning. Please help.',
      time: '2026-10-26 09:30 AM',
      attachments: [],
    },
    {
      id: 2,
      sender: 'support@company.com',
      role: 'SUPPORT_AGENT',
      text: 'Hi, I am looking into this. Can you share a screenshot?',
      time: '2026-10-26 10:15 AM',
      attachments: [],
    },
    {
      id: 3,
      sender: 'jaddu@company.com',
      role: 'USER',
      text: 'Sure, here it is. The error appears when I click submit.',
      time: '2026-10-26 10:30 AM',
      attachments: [],
    },
  ]);

  useEffect(() => {
    getTicketById(id)
      .then(data => {
        setTicket(data);
        setStatus(data.status);
      })
      .catch(error => console.log(error))
      .finally(() => setLoading(false));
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

  function handleSendReply() {
    if (!replyText.trim() && attachments.length === 0) return;

    // For now just add to local state (no backend yet)
    const newMessage = {
      id: messages.length + 1,
      sender: user.email,
      role: user.role,
      text: replyText,
      time: new Date().toLocaleString(),
      attachments: attachments.map(att => ({
        name: att.name,
        size: att.size,
        type: att.type,
        preview: att.preview,
        // When backend is ready, this will be the URL from server
        url: att.preview || '#',
      })),
    };
    setMessages([...messages, newMessage]);
    setReplyText('');
    setAttachments([]);
  }

  function handleStatusChange(newStatus) {
    // For now just update local state (will connect to backend later)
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
                className={`message ${msg.sender === user.email ? 'message-mine' : 'message-other'}`}
              >
                <div className="message-header">
                  <span className="message-sender">{msg.sender}</span>
                  <span className={`message-role role-${msg.role}`}>{msg.role}</span>
                  <span className="message-time">{msg.time}</span>
                </div>
                {msg.text && <div className="message-text">{msg.text}</div>}

                {/* Show attachments in message */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="message-attachments">
                    {msg.attachments.map((att, i) => (
                      <div key={i} className="message-attachment">
                        {att.type.startsWith('image/') ? (
                          <img src={att.preview || att.url} alt={att.name} className="attachment-image" />
                        ) : (
                          <a href={att.url} className="attachment-file" target="_blank" rel="noreferrer">
                            <span className="attachment-icon">{getFileIcon(att.type)}</span>
                            <span className="attachment-name">{att.name}</span>
                            <span className="attachment-size">{formatFileSize(att.size)}</span>
                          </a>
                        )}
                      </div>
                    ))}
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
