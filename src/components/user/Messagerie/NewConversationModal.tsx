import React, { useState, useEffect } from 'react';
import { messagingService, Conversation } from '../../../services/messagingService';
import { X, Users, Search, Crown, Check } from 'lucide-react';

interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
}

interface NewConversationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConversationCreated: (conversation: Conversation) => void;
  currentUserId: string;
}

export const NewConversationModal: React.FC<NewConversationModalProps> = ({
  isOpen,
  onClose,
  onConversationCreated,
  currentUserId
}) => {
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [conversationTitle, setConversationTitle] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadAvailableUsers();
      // Reset form
      setSelectedUsers([]);
      setConversationTitle('');
      setSearchTerm('');
    }
  }, [isOpen, currentUserId]);

  const loadAvailableUsers = async () => {
    setLoading(true);
    const { users, error } = await messagingService.getAvailableUsers(currentUserId);
    if (!error && users) {
      setAvailableUsers(users);
    }
    setLoading(false);
  };

  const handleUserToggle = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleCreateConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedUsers.length === 0 || creating) return;

    setCreating(true);

    try {
      const { conversation, error } = await messagingService.createConversation({
        title: conversationTitle.trim() || undefined,
        participantIds: selectedUsers
      }, currentUserId);

      if (!error && conversation) {
        onConversationCreated(conversation);
      }
    } catch (error) {
      console.error('Error creating conversation:', error);
    } finally {
      setCreating(false);
    }
  };

  const filteredUsers = availableUsers.filter(user => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      user.first_name.toLowerCase().includes(searchLower) ||
      user.last_name.toLowerCase().includes(searchLower) ||
      user.email.toLowerCase().includes(searchLower)
    );
  });

  const getSelectedUsersNames = () => {
    return selectedUsers
      .map(userId => {
        const user = availableUsers.find(u => u.id === userId);
        return user ? `${user.first_name} ${user.last_name}` : '';
      })
      .filter(Boolean)
      .join(', ');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Users className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900">Nouvelle Conversation</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleCreateConversation} className="flex flex-col flex-1">
          {/* Conversation Title */}
          <div className="p-6 border-b border-gray-200">
            <label htmlFor="conversation-title" className="block text-sm font-medium text-gray-700 mb-2">
              Titre de la conversation (optionnel)
            </label>
            <input
              type="text"
              id="conversation-title"
              value={conversationTitle}
              onChange={(e) => setConversationTitle(e.target.value)}
              placeholder="Entrez un titre pour votre conversation..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Si aucun titre n'est fourni, les noms des participants seront utilisés
            </p>
          </div>

          {/* User Selection */}
          <div className="flex-1 flex flex-col min-h-0">
            <div className="p-6 pb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sélectionner les participants
              </label>
              
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Rechercher un utilisateur..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Selected count */}
              {selectedUsers.length > 0 && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-700">
                    <span className="font-medium">{selectedUsers.length} participant(s) sélectionné(s):</span>
                  </p>
                  <p className="text-sm text-blue-600 mt-1">{getSelectedUsersNames()}</p>
                </div>
              )}
            </div>

            {/* User List */}
            <div className="flex-1 overflow-y-auto px-6">
              {loading ? (
                <div className="text-center py-4 text-gray-500">
                  Chargement des utilisateurs...
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  <Users className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p>Aucun utilisateur trouvé</p>
                </div>
              ) : (
                <div className="space-y-2 pb-4">
                  {filteredUsers.map((user) => {
                    const isSelected = selectedUsers.includes(user.id);
                    const isAdmin = user.role === 'admin';
                    
                    return (
                      <div
                        key={user.id}
                        onClick={() => handleUserToggle(user.id)}
                        className={`p-3 rounded-lg cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-100 border-2 border-blue-300'
                            : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              isAdmin 
                                ? 'bg-gradient-to-br from-yellow-400 to-orange-500' 
                                : 'bg-gradient-to-br from-gray-400 to-gray-600'
                            }`}>
                              {isAdmin ? (
                                <Crown className="w-5 h-5 text-white" />
                              ) : (
                                <span className="text-white font-medium">
                                  {user.first_name.charAt(0)}{user.last_name.charAt(0)}
                                </span>
                              )}
                            </div>
                            {isSelected && (
                              <div className="absolute -top-1 -right-1 bg-blue-600 text-white rounded-full w-5 h-5 flex items-center justify-center">
                                <Check size={12} />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <p className={`font-medium truncate ${
                                isSelected ? 'text-blue-900' : 'text-gray-900'
                              }`}>
                                {user.first_name} {user.last_name}
                              </p>
                              {isAdmin && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                                  Admin
                                </span>
                              )}
                            </div>
                            <p className={`text-sm truncate ${
                              isSelected ? 'text-blue-700' : 'text-gray-500'
                            }`}>
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-gray-200 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={selectedUsers.length === 0 || creating}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {creating ? 'Création...' : 'Créer la conversation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}; 