import React, { useState, useEffect } from 'react';
import { ConversationList } from './ConversationList';
import { MessageView } from './MessageView';
import { NewConversationModal } from './NewConversationModal';
import { messagingService, Conversation } from '../../../services/messagingService';
import { MessageCircle, Plus, Search, Crown } from 'lucide-react';

interface AdminMessagerieProps {
  adminUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
}

export const AdminMessagerie: React.FC<AdminMessagerieProps> = ({ adminUser }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [showNewConversationModal, setShowNewConversationModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadConversations();
  }, [adminUser.id]);

  const loadConversations = async () => {
    setLoading(true);
    const { conversations: data, error } = await messagingService.getConversations(adminUser.id);
    if (!error && data) {
      setConversations(data);
    }
    setLoading(false);
  };

  const handleConversationCreated = (conversation: Conversation) => {
    setConversations(prev => [conversation, ...prev]);
    setSelectedConversation(conversation);
    setShowNewConversationModal(false);
  };

  const handleMessageSent = () => {
    // Reload conversations to update last message and timestamp
    loadConversations();
  };

  const filteredConversations = conversations.filter(conv => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      (conv.title && conv.title.toLowerCase().includes(searchLower)) ||
      conv.participants?.some(p => 
        p.user && (
          `${p.user.first_name} ${p.user.last_name}`.toLowerCase().includes(searchLower) ||
          p.user.email.toLowerCase().includes(searchLower)
        )
      )
    );
  });

  // Get stats for admin dashboard
  const totalConversations = conversations.length;
  const unreadConversations = conversations.filter(conv => conv.unread_count && conv.unread_count > 0).length;
  const totalUnreadMessages = conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Chargement des conversations...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white rounded-lg shadow">
      {/* Admin Header with Stats */}
      <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <Crown className="w-6 h-6" />
              <h2 className="text-lg font-semibold">Messagerie Administrateur</h2>
            </div>
          </div>
          <button
            onClick={() => setShowNewConversationModal(true)}
            className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition-colors"
            title="Nouvelle conversation"
          >
            <Plus size={20} />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white bg-opacity-10 rounded-lg p-3">
            <div className="text-2xl font-bold">{totalConversations}</div>
            <div className="text-sm opacity-90">Conversations totales</div>
          </div>
          <div className="bg-white bg-opacity-10 rounded-lg p-3">
            <div className="text-2xl font-bold">{unreadConversations}</div>
            <div className="text-sm opacity-90">Non lues</div>
          </div>
          <div className="bg-white bg-opacity-10 rounded-lg p-3">
            <div className="text-2xl font-bold">{totalUnreadMessages}</div>
            <div className="text-sm opacity-90">Messages non lus</div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Sidebar - Conversation List */}
        <div className="w-1/3 border-r border-gray-200 flex flex-col">
          {/* Search */}
          <div className="p-4 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Rechercher une conversation..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto">
            <ConversationList
              conversations={filteredConversations}
              selectedConversation={selectedConversation}
              onConversationSelect={setSelectedConversation}
              currentUserId={adminUser.id}
              isAdmin={true}
            />
          </div>
        </div>

        {/* Main Content - Message View */}
        <div className="flex-1">
          {selectedConversation ? (
            <MessageView
              conversation={selectedConversation}
              currentUser={adminUser}
              onMessageSent={handleMessageSent}
              isAdmin={true}
            />
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center text-gray-500">
                <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-xl font-medium mb-2">Sélectionnez une conversation</h3>
                <p className="text-gray-400">Choisissez une conversation existante ou créez-en une nouvelle</p>
                <p className="text-sm text-blue-600 mt-2">Mode Administrateur</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation Modal */}
      {showNewConversationModal && (
        <NewConversationModal
          isOpen={showNewConversationModal}
          onClose={() => setShowNewConversationModal(false)}
          onConversationCreated={handleConversationCreated}
          currentUserId={adminUser.id}
          isAdmin={true}
        />
      )}
    </div>
  );
}; 