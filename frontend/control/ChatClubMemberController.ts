import { sharedClubController } from './ClubController';

export class ChatClubMemberController {
  chatClubMember(senderId: string, receiverId: string, content: string): boolean {
    return sharedClubController.chatClubMember(senderId, receiverId, content);
  }
}
