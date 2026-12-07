import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BuyerLayout } from '@/components/layout/BuyerLayout';
import { Button, Badge, Card } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase';
import { formatDateTime } from '@/lib/formatters';
import { Notification } from '@/types';
import { Bell, CheckCheck, Trash2, Tag, Users, ShieldAlert, AlertCircle } from 'lucide-react';

export function NotificationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setNotifications((data || []) as Notification[]);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkOneRead = async (notifId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
    await supabase.from('notifications').update({ read: true }).eq('id', notifId);
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);

    if (error) {
      toast({ type: 'error', title: 'Could not update notifications', message: error.message });
      return;
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast({ type: 'info', title: 'All marked as read' });
  };

  const handleClearAll = async () => {
    if (!user) return;
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('user_id', user.id);

    if (error) {
      toast({ type: 'error', title: 'Could not clear notifications', message: error.message });
      return;
    }
    setNotifications([]);
    toast({ type: 'info', title: 'Notifications cleared' });
  };

  const hasUnread = notifications.some((n) => !n.read);

  return (
    <BuyerLayout>
      <div className="space-y-6 max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#53565A]" />
              <h1 className="text-2xl font-medium tracking-tight text-[#101820]">
                Notifications Center
              </h1>
            </div>
            <p className="text-xs text-[#75787B] mt-1">
              Real-time alerts for dealer quotation revisions, group milestones, and bookings.
            </p>
          </div>

          {notifications.length > 0 && (
            <div className="flex items-center gap-2">
              {hasUnread && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleMarkAllRead}
                  leftIcon={<CheckCheck className="w-4 h-4" />}
                >
                  Mark all read
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="text-[#75787B] hover:text-[#991B1B]"
                leftIcon={<Trash2 className="w-4 h-4" />}
              >
                Clear
              </Button>
            </div>
          )}
        </div>

        {loadError && (
          <div className="p-4 rounded-none bg-[#FEF2F2] border border-[#FECACA] flex items-center gap-2.5 text-xs text-[#991B1B]">
            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {isLoading ? (
          <div className="py-16 text-center text-[#75787B]">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <Card className="text-center py-16 p-8">
            <Bell className="w-12 h-12 text-[#53565A] mx-auto mb-3" />
            <h3 className="text-base font-medium text-[#101820]">You're all caught up!</h3>
            <p className="text-xs text-[#75787B] max-w-xs mx-auto mt-1">
              You will receive notifications here whenever a dealer updates a price or a group condition changes.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notif) => {
              const icon =
                notif.type === 'PRICE_CHANGE' ? (
                  <Tag className="w-4 h-4 text-[#047857]" />
                ) : notif.type === 'NEW_ELIGIBLE_GROUP' || notif.type === 'NEW_GROUP' ? (
                  <Users className="w-4 h-4 text-[#53565A]" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[#53565A]" />
                );

              return (
                <Card
                  key={notif.id}
                  className={`p-4 transition-colors ${
                    !notif.read ? 'border-l-2 border-l-[#F06E00] bg-[#FFF7ED]/30' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#F2F1F1] border border-[#D9D9D6] flex items-center justify-center shrink-0 mt-0.5">
                      {icon}
                    </div>

                    <div className="flex-1 min-w-0 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-medium text-[#101820]">{notif.title}</h4>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-[#75787B]">
                            {formatDateTime(notif.created_at)}
                          </span>
                          {!notif.read && <Badge variant="brand" size="sm">New</Badge>}
                        </div>
                      </div>
                      <p className="text-[#53565A] mt-0.5 leading-relaxed">{notif.message}</p>
                      <div className="flex items-center gap-3 mt-2">
                        {notif.link_url &&
                          (notif.link_url.startsWith('http') ? (
                            <a
                              href={notif.link_url}
                              onClick={() => handleMarkOneRead(notif.id)}
                              className="font-semibold text-[#53565A] hover:underline"
                            >
                              View Details →
                            </a>
                          ) : (
                            <Link
                              to={notif.link_url}
                              onClick={() => handleMarkOneRead(notif.id)}
                              className="font-semibold text-[#53565A] hover:underline"
                            >
                              View Details →
                            </Link>
                          ))}
                        {!notif.read && (
                          <button
                            type="button"
                            onClick={() => handleMarkOneRead(notif.id)}
                            className="text-[#75787B] hover:text-[#101820] font-medium"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </BuyerLayout>
  );
}
