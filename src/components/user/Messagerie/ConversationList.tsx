import React from 'react';
import { Conversation } from '../../../services/messagingService';
import { UserCircle, Clock, Crown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ConversationListProps {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  onConversationSelect: (conversation: Conversation) => void;
  currentUserId: string;
}

export const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  selectedConversation,
  onConversationSelect,
  currentUserId
}) => {
  const getConversationTitle = (conversation: Conversation) => {
    if (conversation.title) {
      return conversation.title;
    }
    
    // Generate title from participants (excluding current user)
    const otherParticipants = conversation.participants?.filter(p => p.user_id !== currentUserId) || [];
    if (otherParticipants.length === 0) return 'Moi';
    
    return otherParticipants
      .map(p => p.user ? `${p.user.first_name} ${p.user.last_name}` : 'Utilisateur')
      .join(', ');
  };

  const getConversationSubtitle = (conversation: Conversation) => {
    const otherParticipants = conversation.participants?.filter(p => p.user_id !== currentUserId) || [];
    if (otherParticipants.length === 0) return 'Vous seul dans cette conversation';
    
    const roles = otherParticipants.map(p => p.user?.role || 'user');
    const hasAdmin = roles.includes('admin');
    
    if (hasAdmin) {
      return '• Support Administrateur';
    }
    
    return `• ${otherParticipants.length} participant${otherParticipants.length > 1 ? 's' : ''}`;
  };

  const formatLastMessageTime = (timestamp: string) => {
    try {
      return formatDistanceToNow(new Date(timestamp), { 
        addSuffix: true, 
        locale: fr 
      });
    } catch {
      return '';
    }
  };

  if (conversations.length === 0) {
    return (
      <div className="p-6 text-center text-gray-500">
        <UserCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
        <p className="text-sm">Aucune conversation</p>
        <p className="text-xs text-gray-400 mt-1">Créez votre première conversation</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {conversations.map((conversation) => {
        const isSelected = selectedConversation?.id === conversation.id;
        const hasUnread = conversation.unread_count && conversation.unread_count > 0;
        const title = getConversationTitle(conversation);
        const subtitle = getConversationSubtitle(conversation);
        const otherParticipants = conversation.participants?.filter(p => p.user_id !== currentUserId) || [];
        const hasAdminParticipant = otherParticipants.some(p => p.user?.role === 'admin');

        return (
          <div
            key={conversation.id}
            onClick={() => onConversationSelect(conversation)}
            className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
              isSelected ? 'bg-blue-50 border-r-2 border-blue-500' : ''
            }`}
          >
            <div className="flex items-start space-x-3">
              {/* Avatar */}
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                  {hasAdminParticipant ? (
                    <Crown className="w-6 h-6 text-white" />
                  ) : (
                    <UserCircle className="w-6 h-6 text-white" />
                  )}
                </div>
                {hasUnread && (
                  <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {conversation.unread_count! > 99 ? '99+' : conversation.unread_count}
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className={`text-sm font-medium truncate ${
                    hasUnread ? 'text-gray-900 font-semibold' : 'text-gray-700'
                  }`}>
                    {title}
                  </h3>
                  <div className="flex items-center space-x-1 text-xs text-gray-400">
                    <Clock className="w-3 h-3" />
                    <span>{formatLastMessageTime(conversation.last_message_at)}</span>
                  </div>
                </div>

                <p className="text-xs text-gray-500 truncate mt-1">
                  {subtitle}
                </p>

                {/* Last message preview if available */}
                {conversation.last_message?.content && (
                  <p className={`text-xs truncate mt-1 ${
                    hasUnread ? 'text-gray-600 font-medium' : 'text-gray-400'
                  }`}>
                    {conversation.last_message.content}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}; 