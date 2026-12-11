export type DonationStatus = 'available' | 'reserved' | 'completed' | 'withdrawn';
export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled';
export type ConditionGrade = 'New' | 'Like New' | 'Good' | 'Fair';
export type NotificationType = 'request' | 'status' | 'system' | 'message';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  iconName: string;
  subcategories: string[];
}

export interface Donation {
  id: string;
  itemName: string;
  category: string;
  subcategory: string;
  condition: ConditionGrade;
  description: string;
  quantity: number;
  availableQuantity: number;
  pickupArea: string;
  status: DonationStatus;
  imageUrl: string;
  donorName: string;
  donorId?: string;
  categorySlug?: string;
  createdAt: string;
}

export interface DonationRequest {
  id: string;
  donationId: string;
  itemName: string;
  requestedQuantity: number;
  message: string;
  status: RequestStatus;
  requesterName: string;
  createdAt: string;
}

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  city: string | null;
  locality: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
}
