import React, { useState, useEffect, useRef } from 'react';
import { Conversation, Message, messagingService } from '../../../services/messagingService';
import { User } from '../../../utils/userService';
import { Send, Paperclip, Download, Image as ImageIcon, FileText, Crown, User as UserIcon } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface MessageViewProps {
  conversation: Conversation;
  currentUser: User;
  onMessageSent: () => void;
}

export const MessageView: React.FC<MessageViewProps> = ({
  conversation,
  currentUser,
  onMessageSent
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (conversation) {
      loadMessages();
      markAsRead();
    }
  }, [conversation.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    setLoading(true);
    const { messages: data, error } = await messagingService.getMessages(conversation.id, currentUser.id);
    if (!error && data) {
      setMessages(data);
    }
    setLoading(false);
  };

  const markAsRead = async () => {
    await messagingService.markAsRead(conversation.id, currentUser.id);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if ((!messageText.trim() && selectedFiles.length === 0) || sending) return;

    setSending(true);

    try {
      const messageData = {
        conversation_id: conversation.id,
        content: messageText.trim() || undefined,
        message_type: selectedFiles.length > 0 ? 'file' as const : 'text' as const,
        attachments: selectedFiles.length > 0 ? selectedFiles : undefined
      };

      const { message, error } = await messagingService.sendMessage(messageData, currentUser.id);
      
      if (!error && message) {
        setMessages(prev => [...prev, message]);
        setMessageText('');
        setSelectedFiles([]);
        onMessageSent();
        scrollToBottom();
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles(prev => [...prev, ...files]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatMessageTime = (timestamp: string) => {
    try {
      return formatDistanceToNow(new Date(timestamp), { 
        addSuffix: true, 
        locale: fr 
      });
    } catch {
      return '';
    }
  };

  const getConversationTitle = () => {
    if (conversation.title) return conversation.title;
    
    const otherParticipants = conversation.participants?.filter(p => p.user_id !== currentUser.id) || [];
    return otherParticipants
      .map(p => p.user ? `${p.user.first_name} ${p.user.last_name}` : 'Utilisateur')
      .join(', ') || 'Conversation';
  };

  const isImageFile = (mimeType: string) => mimeType.startsWith('image/');

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return ImageIcon;
    return FileText;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-lg text-gray-600">Chargement des messages...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
            {conversation.participants?.some(p => p.user_id !== currentUser.id && p.user?.role === 'admin') ? (
              <Crown className="w-5 h-5 text-white" />
            ) : (
              <UserIcon className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{getConversationTitle()}</h3>
            <p className="text-sm text-gray-500">
              {conversation.participants?.filter(p => p.user_id !== currentUser.id).length || 0} participant(s)
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <p>Aucun message dans cette conversation</p>
            <p className="text-sm text-gray-400 mt-1">Envoyez le premier message !</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = message.sender_id === currentUser.id;
            const senderName = isOwn 
              ? 'Vous' 
              : `${message.sender?.first_name} ${message.sender?.last_name}`;
            const isAdmin = message.sender?.role === 'admin';

            return (
              <div
                key={message.id}
                className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-1' : 'order-2'}`}>
                  {/* Sender info */}
                  <div className={`flex items-center space-x-2 mb-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                    {!isOwn && isAdmin && <Crown className="w-3 h-3 text-yellow-500" />}
                    <span className="text-xs text-gray-500 font-medium">{senderName}</span>
                    <span className="text-xs text-gray-400">{formatMessageTime(message.created_at)}</span>
                  </div>

                  {/* Message bubble */}
                  <div className={`rounded-lg p-3 ${
                    isOwn 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-900'
                  }`}>
                    {message.content && (
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    )}

                    {/* Attachments */}
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {message.attachments.map((attachment) => {
                          const FileIcon = getFileIcon(attachment.mime_type);
                          
                          if (isImageFile(attachment.mime_type)) {
                            return (
                              <div key={attachment.id} className="relative">
                                <img
                                  src={attachment.file_url || ''}
                                  alt={attachment.original_filename}
                                  className="rounded max-w-full h-auto max-h-48 cursor-pointer"
                                  onClick={() => window.open(attachment.file_url || '', '_blank')}
                                />
                                <a
                                  href={attachment.file_url || ''}
                                  download={attachment.original_filename}
                                  className="absolute top-2 right-2 p-1 bg-black bg-opacity-50 rounded hover:bg-opacity-70"
                                >
                                  <Download className="w-4 h-4 text-white" />
                                </a>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={attachment.id}
                              className={`p-2 rounded border ${
                                isOwn ? 'bg-blue-500 border-blue-400' : 'bg-white border-gray-200'
                              }`}
                            >
                              <div className="flex items-center space-x-2">
                                <FileIcon className={`w-4 h-4 ${isOwn ? 'text-white' : 'text-gray-600'}`} />
                                <div className="flex-1 min-w-0">
                                  <p className={`text-sm font-medium truncate ${
                                    isOwn ? 'text-white' : 'text-gray-900'
                                  }`}>
                                    {attachment.original_filename}
                                  </p>
                                  <p className={`text-xs ${
                                    isOwn ? 'text-blue-100' : 'text-gray-500'
                                  }`}>
                                    {formatFileSize(attachment.file_size)}
                                  </p>
                                </div>
                                <a
                                  href={attachment.file_url || ''}
                                  download={attachment.original_filename}
                                  className={`p-1 rounded hover:bg-opacity-70 ${
                                    isOwn ? 'hover:bg-blue-700' : 'hover:bg-gray-100'
                                  }`}
                                >
                                  <Download className={`w-4 h-4 ${isOwn ? 'text-white' : 'text-gray-600'}`} />
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        {/* Selected files preview */}
        {selectedFiles.length > 0 && (
          <div className="mb-3 p-2 bg-gray-50 rounded-lg">
            <div className="flex flex-wrap gap-2">
              {selectedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 bg-white px-3 py-1 rounded border"
                >
                  <FileText className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700 truncate max-w-32">{file.name}</span>
                  <button
                    onClick={() => removeFile(index)}
                    className="text-red-500 hover:text-red-700 text-xs"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-end space-x-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            multiple
            className="hidden"
            accept="image/*,.pdf,.doc,.docx,.txt"
          />
          
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <Paperclip size={20} />
          </button>

          <div className="flex-1">
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Tapez votre message..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={1}
              disabled={sending}
            />
          </div>

          <button
            type="submit"
            disabled={(!messageText.trim() && selectedFiles.length === 0) || sending}
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}; 