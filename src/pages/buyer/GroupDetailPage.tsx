import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { BuyerLayout } from '@/components/layout/BuyerLayout';
import { Button, Badge, Card, CardHeader, CardTitle, CardContent, Modal } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import {
  fetchGroupById,
  fetchGroupMembers,
  fetchBuyerJoinedGroups,
  leaveGroup,
  joinGroup,
} from '@/lib/groupService';
import { fetchPlatformSettings, DEFAULT_PLATFORM_SETTINGS } from '@/lib/catalogService';
import { formatINR, formatMemberName, calculateDaysUntilVisible, formatDate } from '@/lib/formatters';
import { Group, GroupMember } from '@/types';
import {
  Clock,
  Sparkles,
  Share2,
  Copy,
  Check,
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  LogOut,
  FileText,
  Compass,
  PlusCircle,
  HelpCircle,
  AlertCircle,
} from 'lucide-react';

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [hasBookedInGroup, setHasBookedInGroup] = useState(false);
  const [visibilityDays, setVisibilityDays] = useState(
    DEFAULT_PLATFORM_SETTINGS.groupVisibilityDaysFor2Members
  );
  const [visibilityThreshold, setVisibilityThreshold] = useState(
    DEFAULT_PLATFORM_SETTINGS.visibilityMemberThreshold
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Leave confirmation modal
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isRejoining, setIsRejoining] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!id) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError(null);
      try {
        const [g, settings, joinedGroups] = await Promise.all([
          fetchGroupById(id),
          fetchPlatformSettings(),
          user ? fetchBuyerJoinedGroups(user.id) : Promise.resolve([]),
        ]);
        if (cancelled) return;

        setVisibilityDays(settings.groupVisibilityDaysFor2Members);
        setVisibilityThreshold(settings.visibilityMemberThreshold);

        const joinedMatch = joinedGroups.find((jg) => jg.id === id);
        setHasBookedInGroup(joinedMatch?.membership_status === 'BOOKED');

        if (g) {
          setGroup(g);
          const m = await fetchGroupMembers(g.id);
          if (!cancelled) {
            setMembers(m);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load group details.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, user]);

  if (isLoading) {
    return (
      <BuyerLayout>
        <div className="py-20 text-center text-[#75787B]">Loading group details...</div>
      </BuyerLayout>
    );
  }

  // Handle cancelled or expired group state (Section 2)
  if (group && (group.status === 'CANCELLED' || group.status === 'EXPIRED')) {
    return (
      <BuyerLayout>
        <div className="max-w-xl mx-auto py-12 text-center space-y-6">
          <div className="w-16 h-16 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] flex items-center justify-center mx-auto text-[#75787B]">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div>
            <Badge variant="danger" size="md">Group {group.status}</Badge>
            <h2 className="text-2xl font-medium text-[#101820] mt-2">
              This buying group has concluded
            </h2>
            <p className="text-xs text-[#75787B] mt-1">
              The validity window has closed or the tender was cancelled before booking.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link to="/buyer/groups/find">
              <Button variant="secondary" size="md" leftIcon={<Compass className="w-4 h-4" />}>
                Find a Similar Group
              </Button>
            </Link>
            <Link to="/buyer/groups/create">
              <Button variant="primary" size="md" leftIcon={<PlusCircle className="w-4 h-4" />}>
                Create a New Group
              </Button>
            </Link>
          </div>
        </div>
      </BuyerLayout>
    );
  }

  if (loadError || !group) {
    return (
      <BuyerLayout>
        <div className="py-20 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-[#B91C1C] mx-auto" />
          <h2 className="text-lg font-medium text-[#101820]">
            {loadError || 'Group not found'}
          </h2>
          <Link to="/buyer/groups/find">
            <Button variant="secondary" size="sm">Back to Find Groups</Button>
          </Link>
        </div>
      </BuyerLayout>
    );
  }

  const activeCount = group.member_count ?? members.filter((m) => m.status === 'ACTIVE').length;
  const isMember = members.some((m) => m.user_id === user?.id && m.status === 'ACTIVE');
  const isCreator =
    members.some((m) => m.user_id === user?.id && m.is_creator && m.status === 'ACTIVE') ||
    (isMember && group.created_by === user?.id);
  const isOpenGroup = ['FORMING', 'OPEN_FOR_QUOTES', 'OFFERS_RECEIVED'].includes(group.status);
  const isStrongGroup = activeCount >= (group.target_members || 10);
  const daysInfo = calculateDaysUntilVisible(group.created_at, visibilityDays);
  const isVisibleToDealers = Boolean(
    group.is_visible_to_dealers ||
      activeCount >= visibilityThreshold ||
      (activeCount === 2 && daysInfo.isVisible)
  );

  const inviteUrl = `${window.location.origin}/buyer/groups/find?variantId=${group.variant_id}&districtId=${group.district_id}&inviteGroup=${group.id}`;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      toast({
        type: 'success',
        title: 'Invite Link Copied!',
        message: 'Share this link with interested buyers in your district.',
      });
      setTimeout(() => setCopiedInvite(false), 3000);
    } catch {
      toast({
        type: 'info',
        title: 'Copy Invite Link',
        message: inviteUrl,
      });
    }
  };

  const handleLeaveGroup = async () => {
    if (!user || isLeaving) return;
    setIsLeaving(true);
    try {
      const res = await leaveGroup(group.id, user.id);
      if (res.success) {
        toast({
          type: 'info',
          title: 'You left the group',
          message: 'You have been removed. You can rejoin at any time while the group remains open.',
        });
        setShowLeaveModal(false);
        navigate('/buyer/groups');
      } else {
        toast({
          type: 'error',
          title: 'Could Not Leave Group',
          message: res.error || 'Unable to leave group.',
        });
      }
    } catch (err) {
      toast({
        type: 'error',
        title: 'Could Not Leave Group',
        message: err instanceof Error ? err.message : 'Unable to leave group.',
      });
    } finally {
      setIsLeaving(false);
    }
  };

  const handleRejoin = async () => {
    if (!user || !profile || isRejoining) return;
    setIsRejoining(true);
    try {
      const res = await joinGroup(group.id, user.id, profile.full_name);
      if (res.success) {
        toast({
          type: 'success',
          title: 'Joined Group',
          message: 'You are now an active member of this group.',
        });
        const [updatedGroup, updatedMembers] = await Promise.all([
          fetchGroupById(group.id),
          fetchGroupMembers(group.id),
        ]);
        if (updatedGroup) setGroup(updatedGroup);
        setMembers(updatedMembers);
      } else {
        toast({
          type: 'error',
          title: 'Could not join',
          message: res.error || 'Unable to join group.',
        });
      }
    } finally {
      setIsRejoining(false);
    }
  };

  return (
    <BuyerLayout>
      <div className="space-y-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/buyer/groups"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#75787B] hover:text-[#101820] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to My Groups
          </Link>
          {isMember && (
            <button
              onClick={() => setShowLeaveModal(true)}
              className="text-xs font-semibold text-[#B91C1C] hover:text-[#991B1B] hover:underline flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Group
            </button>
          )}
        </div>

        {/* Group Header Card */}
        <Card className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">{group.variant?.model?.manufacturer?.name}</Badge>
                <Badge variant="outline">{group.variant?.transmission}</Badge>
                <Badge variant="default">{group.variant?.fuel_type}</Badge>
                {isStrongGroup && (
                  <Badge variant="milestone">
                    <Sparkles className="w-3.5 h-3.5 text-[#53565A] mr-1" />
                    Strong Group ({activeCount}/{group.target_members})
                  </Badge>
                )}
                {isCreator && (
                  <Badge variant="default" className="bg-[#F2F1F1] text-[#101820] border-[#D9D9D6]">
                    You are Group Creator
                  </Badge>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#101820]">
                {group.variant?.model?.name} — {group.variant?.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#53565A]">
                <span>
                  District: <strong className="text-[#101820]">{group.district?.name}</strong>
                </span>
                <span>•</span>
                <span>
                  Created: <strong>{formatDate(group.created_at)}</strong>
                </span>
                <span>•</span>
                <span>
                  Indicative Ex-Showroom:{' '}
                  <strong className="text-[#101820]">
                    {formatINR(group.variant?.ex_showroom_price)}
                  </strong>
                </span>
                <span>•</span>
                <span className="text-[#101820] font-semibold">
                  {group.bookings_so_far || 0} Booked So Far
                </span>
              </div>

              {/* Waiting text / Countdown or Visibility Confirmation */}
              <div className="pt-2">
                {group.status === 'COMPLETED' ? (
                  <div className="p-3 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] flex items-center gap-2.5 text-xs text-[#101820] font-medium">
                    <ShieldCheck className="w-4 h-4 text-[#53565A] shrink-0" />
                    <span>
                      <strong>Group Completed:</strong> Bookings for this buying pool have concluded.
                    </span>
                  </div>
                ) : isVisibleToDealers ? (
                  <div className="p-3 rounded-none bg-[#ECFDF5] border border-[#A7F3D0] flex items-center gap-2.5 text-xs text-[#065F46] font-medium">
                    <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>
                      <strong>Visible to Authorized Dealers:</strong> Showrooms in {group.district?.name} are actively reviewing this group and submitting quotes.
                    </span>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-none bg-[#FFF7ED] border border-[#FDBA74] space-y-1 text-xs text-[#9A3412]">
                    <div className="flex items-center gap-2 font-medium">
                      <Clock className="w-4 h-4 text-[#F06E00] shrink-0" />
                      <span>Dealer Visibility Waiting Gate</span>
                    </div>
                    <p className="leading-relaxed">
                      {activeCount === 2 ? (
                        <>
                          This group has 2 members. It automatically becomes visible to dealers in{' '}
                          <strong>{daysInfo.daysRemaining} days</strong>, or immediately upon a {visibilityThreshold}rd member joining.
                        </>
                      ) : (
                        <>
                          Becomes visible to dealers at {visibilityThreshold} members, or after {visibilityDays} days with 2 members.
                        </>
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
              <Link to={`/buyer/groups/${group.id}/offers`}>
                <Button variant="primary" size="lg" className="w-full font-medium shadow-sm" rightIcon={<FileText className="w-4 h-4" />}>
                  Compare Dealer Quotes
                </Button>
              </Link>

              {!isMember && !hasBookedInGroup && isOpenGroup && (
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full"
                  onClick={handleRejoin}
                  isLoading={isRejoining}
                >
                  Join This Group
                </Button>
              )}
              {hasBookedInGroup && (
                <Link to="/buyer/bookings">
                  <Button variant="outline" size="lg" className="w-full">
                    View My Booking
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </Card>

        {/* PROMOTED INVITE LINK (Promoted while group has < visibilityThreshold members) */}
        {isOpenGroup && activeCount < visibilityThreshold && (
          <Card className="bg-[#F2F1F1] border border-[#D9D9D6]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#101820]">
                  <Share2 className="w-4 h-4" />
                  <span>Invite Local Buyers & Unlock Quotes Faster</span>
                </div>
                <p className="text-xs text-[#53565A] max-w-lg">
                  Share your private group invite link. Once {visibilityThreshold} buyers in {group.district?.name} join, dealers are immediately notified to submit quotations.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCopyInvite}
                  leftIcon={copiedInvite ? <Check className="w-4 h-4 text-[#047857]" /> : <Copy className="w-4 h-4" />}
                >
                  {copiedInvite ? 'Link Copied!' : 'Copy Invite Link'}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* 2-COLUMN LAYOUT: MEMBERS (REDACTED) & STATUS TIMELINE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Members list (Section 2 & 3: First name + initial only) */}
          <div className="lg:col-span-6 space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base text-[#101820]">
                    Group Members ({activeCount})
                  </CardTitle>
                  <div className="text-[11px] text-[#75787B] flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#047857]" />
                    <span>Privacy enforced: First name + last initial only</span>
                  </div>
                </div>
                {isStrongGroup && <Badge variant="milestone" size="sm">Strong</Badge>}
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-[#D9D9D6]">
                  {members.map((m, index) => (
                    <div key={m.id} className="py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#F2F1F1] border border-[#D9D9D6] flex items-center justify-center text-xs font-medium text-[#101820]">
                          {m.profile?.full_name ? m.profile.full_name.charAt(0) : index + 1}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[#101820] flex items-center gap-1.5">
                            {formatMemberName(m.profile?.full_name)}
                            {m.is_creator && (
                              <span className="text-[10px] font-medium text-white bg-[#101820] px-1.5 py-0.5">
                                Creator
                              </span>
                            )}
                            {m.user_id === user?.id && (
                              <span className="text-[10px] font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] px-1.5 py-0.5">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#53565A]">
                            Joined {formatDate(m.joined_at)}
                          </div>
                        </div>
                      </div>

                      <Badge variant="success" size="sm">Active</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* STATUS TIMELINE & AUDIT LOG */}
          <div className="lg:col-span-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base text-[#101820]">Group Status Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#D9D9D6]">
                  {/* Event 1 */}
                  <div className="relative flex items-start gap-3">
                    <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-[#101820] ring-4 ring-white" />
                    <div>
                      <div className="text-xs font-medium text-[#101820]">Group Created</div>
                      <div className="text-[11px] text-[#75787B]">{formatDate(group.created_at)}</div>
                      <p className="text-xs text-[#53565A] mt-0.5">
                        Initiated in {group.district?.name} with milestone target of {group.target_members} members.
                      </p>
                    </div>
                  </div>

                  {/* Event 2 */}
                  <div className="relative flex items-start gap-3">
                    <div
                      className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full ring-4 ring-white ${
                        isVisibleToDealers ? 'bg-[#047857]' : 'bg-[#D9D9D6]'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-medium text-[#101820]">Dealer Visibility Unlocked</div>
                      <div className="text-[11px] text-[#75787B]">
                        {isVisibleToDealers ? 'Condition Met' : 'Awaiting 3 members or 20-day rule'}
                      </div>
                      <p className="text-xs text-[#53565A] mt-0.5">
                        {isVisibleToDealers
                          ? 'Group tender opened to verified district dealerships.'
                          : 'Dealerships will be invited once membership threshold is achieved.'}
                      </p>
                    </div>
                  </div>

                  {/* Event 3 */}
                  <div className="relative flex items-start gap-3">
                    <div
                      className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full ring-4 ring-white ${
                        group.status === 'OPEN_FOR_QUOTES' ||
                        group.status === 'OFFERS_RECEIVED' ||
                        group.status === 'COMPLETED'
                          ? 'bg-[#F06E00]'
                          : 'bg-[#D9D9D6]'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-medium text-[#101820]">Quotation Competition</div>
                      <p className="text-xs text-[#53565A] mt-0.5">
                        Dealers submit competitive, itemized on-road prices. Buyers compare and choose "I'm interested" or "Book now".
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Privacy notice box */}
            <div className="p-4 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] text-xs text-[#53565A] flex items-start gap-2.5">
              <HelpCircle className="w-4 h-4 text-[#75787B] shrink-0 mt-0.5" />
              <div>
                <strong>Ownership Rule:</strong> If the group creator leaves, the next active member is automatically designated as group owner.
              </div>
            </div>
          </div>
        </div>

        {/* LEAVE GROUP MODAL */}
        <Modal
          isOpen={showLeaveModal}
          onClose={() => setShowLeaveModal(false)}
          title="Leave This Group?"
          description="You can leave at any time before booking without any penalty."
          footer={
            <div className="flex items-center justify-end gap-3 w-full">
              <Button variant="secondary" size="md" onClick={() => setShowLeaveModal(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleLeaveGroup}
                isLoading={isLeaving}
              >
                Confirm Leave Group
              </Button>
            </div>
          }
        >
          <div className="text-xs text-[#53565A] space-y-2 pt-2">
            <p>
              Are you sure you want to leave <strong>{group.variant?.model?.name} ({group.variant?.name})</strong>?
            </p>
            {isCreator && (
              <p className="p-3 bg-[#FFF7ED] border border-[#FDBA74] rounded-none text-[#9A3412]">
                ⚠️ As the group creator, leaving will transfer group ownership to the next active member.
              </p>
            )}
            <p>You can rejoin later if you change your mind while the group is active.</p>
          </div>
        </Modal>
      </div>
    </BuyerLayout>
  );
}
