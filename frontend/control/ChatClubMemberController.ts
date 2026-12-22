// # Actor: Club Member
// Controller for Use Case #39: Chat Club Member
// Called by: components/MemberChatModal.tsx
// Links to: sharedClubController (ClubController.ts)
import { Message, sharedClubController } from './ClubController';

export class ChatClubMemberController {
  // Send and save a message to another club member
  chatClubMember(senderId: string, receiverId: string, content: string): boolean {
    return sharedClubController.chatClubMember(senderId, receiverId, content);
  }

  // BCE alias (#39): +sendMessage(string senderId, string receiverId, string content) : bool
  sendMessage(senderId: string, receiverId: string, content: string): boolean {
    return this.chatClubMember(senderId, receiverId, content);
  }

  // Get previous messages exchanged with a specific member
  getMessages(memberId: string): Message[] {
    return sharedClubController.getMessages(memberId);
  }
}
