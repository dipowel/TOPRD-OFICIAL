export interface AppNotification {
  id: string;
  type: 'bid_approved' | 'bid_created' | 'outbid' | 'ranking_change' | 'general';
  title: string;
  message: string;
  target_user_id?: string;
  target_user_email?: string;
  is_admin_only?: boolean;
  profile_name?: string;
  amount_dop?: number;
  position?: number;
  created_at: string;
  read?: boolean;
}
