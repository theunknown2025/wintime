import { supabase } from '../lib/supabaseClient';

export interface Conversation {
  id: string;
  title: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  is_archived: boolean;
  participants?: ConversationParticipant[];
  last_message?: Message;
  unread_count?: number;
}

export interface ConversationParticipant {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'admin' | 'participant';
  joined_at: string;
  last_read_at: string;
  is_active: boolean;
  user?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    role: string;
  };
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string | null;
  message_type: 'text' | 'file' | 'image' | 'document';
  reply_to_id: string | null;
  is_edited: boolean;
  edited_at: string | null;
  created_at: string;
  updated_at: string;
  sender?: {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
  };
  attachments?: MessageAttachment[];
  reply_to?: Message;
}

export interface MessageAttachment {
  id: string;
  message_id: string;
  filename: string;
  original_filename: string;
  file_size: number;
  mime_type: string;
  file_path: string;
  file_url: string | null;
  created_at: string;
}

export interface CreateConversationData {
  title?: string;
  participantIds: string[];
}

export interface SendMessageData {
  conversation_id: string;
  content?: string;
  message_type?: 'text' | 'file' | 'image' | 'document';
  reply_to_id?: string;
  attachments?: File[];
}

class MessagingService {
  // Conversations
  async createConversation(data: CreateConversationData, userId: string) {
    try {
      // Create conversation
      const { data: conversation, error: conversationError } = await supabase
        .from('conversations')
        .insert({
          title: data.title,
          created_by: userId
        })
        .select()
        .single();

      if (conversationError) throw conversationError;

      // Add participants (including creator)
      const allParticipants = [...new Set([userId, ...data.participantIds])];
      const participants = allParticipants.map(participantId => ({
        conversation_id: conversation.id,
        user_id: participantId,
        role: participantId === userId ? 'admin' : 'participant'
      }));

      const { error: participantsError } = await supabase
        .from('conversation_participants')
        .insert(participants);

      if (participantsError) throw participantsError;

      return { conversation, error: null };
    } catch (error) {
      console.error('Error creating conversation:', error);
      return { conversation: null, error };
    }
  }

  async getConversations(userId: string) {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          participants:conversation_participants!inner(
            *,
            user:users(id, first_name, last_name, email, role)
          )
        `)
        .eq('conversation_participants.user_id', userId)
        .eq('conversation_participants.is_active', true)
        .order('last_message_at', { ascending: false });

      if (error) throw error;

      // Get unread count for each conversation
      const conversationsWithUnread = await Promise.all(
        data.map(async (conversation: any) => {
          const participant = await this.getParticipant(conversation.id, userId);
          const unreadCount = await this.getUnreadCount(conversation.id, participant?.last_read_at || conversation.created_at);
          
          return {
            ...conversation,
            unread_count: unreadCount
          };
        })
      );

      return { conversations: conversationsWithUnread, error: null };
    } catch (error) {
      console.error('Error getting conversations:', error);
      return { conversations: [], error };
    }
  }

  async getConversation(conversationId: string, userId: string) {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          participants:conversation_participants(
            *,
            user:users(id, first_name, last_name, email, role)
          )
        `)
        .eq('id', conversationId)
        .single();

      if (error) throw error;

      // Check if user is participant
      const isParticipant = data.participants.some((p: any) => p.user_id === userId && p.is_active);
      if (!isParticipant) {
        throw new Error('Access denied');
      }

      return { conversation: data, error: null };
    } catch (error) {
      console.error('Error getting conversation:', error);
      return { conversation: null, error };
    }
  }

  // Messages
  async sendMessage(data: SendMessageData, userId: string) {
    try {
      // First, verify user can send messages to this conversation
      const { conversation, error: convError } = await this.getConversation(data.conversation_id, userId);
      if (convError || !conversation) {
        throw new Error('Access denied');
      }

      // Create message
      const { data: message, error: messageError } = await supabase
        .from('messages')
        .insert({
          conversation_id: data.conversation_id,
          sender_id: userId,
          content: data.content,
          message_type: data.message_type || 'text',
          reply_to_id: data.reply_to_id
        })
        .select()
        .single();

      if (messageError) throw messageError;

      // Handle file attachments if any
      if (data.attachments && data.attachments.length > 0) {
        await this.uploadAttachments(message.id, data.attachments);
      }

      // Get complete message with sender info
      const completeMessage = await this.getMessage(message.id);

      return { message: completeMessage.message, error: null };
    } catch (error) {
      console.error('Error sending message:', error);
      return { message: null, error };
    }
  }

  async getMessages(conversationId: string, userId: string, limit = 50, before?: string) {
    try {
      // Verify access
      const { conversation, error: convError } = await this.getConversation(conversationId, userId);
      if (convError || !conversation) {
        throw new Error('Access denied');
      }

      let query = supabase
        .from('messages')
        .select(`
          *,
          sender:users(id, first_name, last_name, role),
          attachments:message_attachments(*),
          reply_to:messages(
            id, content, sender_id,
            sender:users(id, first_name, last_name)
          )
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (before) {
        query = query.lt('created_at', before);
      }

      const { data, error } = await query;

      if (error) throw error;

      return { messages: data.reverse(), error: null };
    } catch (error) {
      console.error('Error getting messages:', error);
      return { messages: [], error };
    }
  }

  async getMessage(messageId: string) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:users(id, first_name, last_name, role),
          attachments:message_attachments(*),
          reply_to:messages(
            id, content, sender_id,
            sender:users(id, first_name, last_name)
          )
        `)
        .eq('id', messageId)
        .single();

      if (error) throw error;

      return { message: data, error: null };
    } catch (error) {
      console.error('Error getting message:', error);
      return { message: null, error };
    }
  }

  // File attachments
  async uploadAttachments(messageId: string, files: File[]) {
    try {
      const attachments = [];

      for (const file of files) {
        const filename = `${Date.now()}-${Math.random().toString(36).substring(7)}-${file.name}`;
        const bucket = file.type.startsWith('image/') ? 'message-images' : 'message-attachments';
        const filePath = `${messageId}/${filename}`;

        // Upload file to storage
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from(bucket)
          .getPublicUrl(filePath);

        // Save attachment record
        const { data: attachment, error: attachmentError } = await supabase
          .from('message_attachments')
          .insert({
            message_id: messageId,
            filename,
            original_filename: file.name,
            file_size: file.size,
            mime_type: file.type,
            file_path: filePath,
            file_url: publicUrl
          })
          .select()
          .single();

        if (attachmentError) throw attachmentError;

        attachments.push(attachment);
      }

      return { attachments, error: null };
    } catch (error) {
      console.error('Error uploading attachments:', error);
      return { attachments: [], error };
    }
  }

  // Helper methods
  async markAsRead(conversationId: string, userId: string) {
    try {
      const { error } = await supabase
        .from('conversation_participants')
        .update({ last_read_at: new Date().toISOString() })
        .eq('conversation_id', conversationId)
        .eq('user_id', userId);

      if (error) throw error;
      return { success: true, error: null };
    } catch (error) {
      console.error('Error marking as read:', error);
      return { success: false, error };
    }
  }

  async getUnreadCount(conversationId: string, lastReadAt: string) {
    try {
      const { count, error } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', conversationId)
        .gt('created_at', lastReadAt);

      if (error) throw error;
      return count || 0;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  async getParticipant(conversationId: string, userId: string) {
    try {
      const { data, error } = await supabase
        .from('conversation_participants')
        .select('*')
        .eq('conversation_id', conversationId)
        .eq('user_id', userId)
        .eq('is_active', true)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return null;
    }
  }

  // Get all users for creating conversations (admins can see all users, users can see admins)
  async getAvailableUsers(currentUserId: string) {
    try {
      const { data: currentUser, error: userError } = await supabase
        .from('users')
        .select('role')
        .eq('id', currentUserId)
        .single();

      if (userError) throw userError;

      let query = supabase
        .from('users')
        .select('id, first_name, last_name, email, role')
        .neq('id', currentUserId);

      // If current user is not admin, only show admins
      if (currentUser.role !== 'admin') {
        query = query.eq('role', 'admin');
      }

      const { data, error } = await query;

      if (error) throw error;
      return { users: data, error: null };
    } catch (error) {
      console.error('Error getting available users:', error);
      return { users: [], error };
    }
  }
}

export const messagingService = new MessagingService(); 