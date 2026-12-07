import { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { BuyerLayout } from '@/components/layout/BuyerLayout';
import { Button, Badge, Card, Modal } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import {
  fetchGroupsForDistrict,
  fetchBuyerJoinedGroups,
  joinGroup,
} from '@/lib/groupService';
import {
  fetchDistricts,
  fetchPlatformSettings,
  DEFAULT_PLATFORM_SETTINGS,
} from '@/lib/catalogService';
import { formatINR, calculateDaysUntilVisible } from '@/lib/formatters';
import { Group, District } from '@/types';
import {
  Compass,
  Users,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  PlusCircle,
  CheckCircle2,
} from 'lucide-react';

export function FindGroupsPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filterVariantId = searchParams.get('variantId');
  const paramDistrictId = searchParams.get('districtId');
  const inviteGroupId = searchParams.get('inviteGroup');

  const [districts, setDistricts] = useState<District[]>([]);
  const homeDistrictId = profile?.district_id || 'd1111111-1111-1111-1111-111111111101';
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    paramDistrictId || homeDistrictId
  );

  useEffect(() => {
    if (paramDistrictId) {
      setSelectedDistrictId(paramDistrictId);
    } else if (profile?.district_id) {
      setSelectedDistrictId(profile.district_id);
    }
  }, [paramDistrictId, profile?.district_id]);

  const currentDistrict =
    districts.find((d) => d.id === selectedDistrictId) ||
    districts[0] ||
    { id: selectedDistrictId, name: 'Selected District', state: '' };
  const isHomeDistrict = !profile?.district_id || selectedDistrictId === profile.district_id;

  const [groups, setGroups] = useState<Group[]>([]);
  const [joinedGroupIds, setJoinedGroupIds] = useState<Set<string>>(new Set());
  const [bookedGroupIds, setBookedGroupIds] = useState<Set<string>>(new Set());
  const [visibilityDays, setVisibilityDays] = useState<number>(
    DEFAULT_PLATFORM_SETTINGS.groupVisibilityDaysFor2Members
  );
  const [visibilityThreshold, setVisibilityThreshold] = useState<number>(
    DEFAULT_PLATFORM_SETTINGS.visibilityMemberThreshold
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Join confirmation modal state
  const [selectedGroupToJoin, setSelectedGroupToJoin] = useState<Group | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    fetchDistricts()
      .then(setDistricts)
      .catch((err) => console.error('Failed to load districts:', err));
    fetchPlatformSettings()
      .then((s) => {
        setVisibilityDays(s.groupVisibilityDaysFor2Members);
        setVisibilityThreshold(s.visibilityMemberThreshold);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!selectedDistrictId) return;
      setIsLoading(true);
      setLoadError(null);
      try {
        const [data, joinedList] = await Promise.all([
          fetchGroupsForDistrict(selectedDistrictId),
          user ? fetchBuyerJoinedGroups(user.id) : Promise.resolve([]),
        ]);

        if (cancelled) return;

        const filtered = filterVariantId
          ? data.filter((g) => g.variant_id === filterVariantId)
          : data;
        setGroups(filtered);

        const activeSet = new Set<string>();
        const bookedSet = new Set<string>();
        for (const jg of joinedList) {
          if (jg.membership_status === 'BOOKED') {
            bookedSet.add(jg.id);
          } else {
            activeSet.add(jg.id);
          }
        }
        setJoinedGroupIds(activeSet);
        setBookedGroupIds(bookedSet);

        if (inviteGroupId) {
          const matchedInvite = filtered.find((g) => g.id === inviteGroupId);
          if (matchedInvite && !activeSet.has(matchedInvite.id) && !bookedSet.has(matchedInvite.id)) {
            setSelectedGroupToJoin(matchedInvite);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load groups for this district.');
          setGroups([]);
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
  }, [selectedDistrictId, filterVariantId, inviteGroupId, user]);

  const handleConfirmJoin = async () => {
    if (!selectedGroupToJoin || !user || !profile) return;
    setIsJoining(true);

    const res = await joinGroup(selectedGroupToJoin.id, user.id, profile.full_name);
    setIsJoining(false);

    if (res.success) {
      toast({
        type: 'success',
        title: 'Joined Group Successfully',
        message: 'You are now a member. You will receive alerts when dealers quote or update prices.',
      });
      setSelectedGroupToJoin(null);
      navigate(`/buyer/groups/${selectedGroupToJoin.id}`);
    } else {
      toast({
        type: 'error',
        title: 'Could Not Join Group',
        message: res.error || 'Failed to join group',
      });
    }
  };

  return (
    <BuyerLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#53565A]" />
              <h1 className="text-2xl font-medium tracking-tight text-[#101820]">
                Find Buying Groups
              </h1>
            </div>
            <p className="text-xs text-[#75787B] mt-1">
              Active tenders in: <strong className="text-[#101820]">{currentDistrict.name} ({currentDistrict.state})</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#75787B] font-medium">District:</span>
              <select
                value={selectedDistrictId}
                onChange={(e) => setSelectedDistrictId(e.target.value)}
                className="text-xs font-semibold px-3 py-2 bg-white border border-[#D9D9D6] rounded-none text-[#101820] focus:outline-none focus:border-[#101820]"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.state})
                  </option>
                ))}
              </select>
            </div>

            <Link to="/buyer/groups/create">
              <Button variant="primary" size="sm" leftIcon={<PlusCircle className="w-4 h-4" />}>
                Create New Group
              </Button>
            </Link>
          </div>
        </div>

        {!isHomeDistrict && (
          <div className="p-4 rounded-none bg-[#FFF7ED] border border-[#FDBA74] flex flex-wrap items-center justify-between gap-3 text-xs text-[#9A3412]">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#F06E00] shrink-0" />
              <span>
                You are previewing another district. AutoGroup membership and joining are restricted to your registered home district.
              </span>
            </div>
            {profile?.district_id && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedDistrictId(profile.district_id as string)}
              >
                Switch to My District
              </Button>
            )}
          </div>
        )}

        {loadError && (
          <div className="p-4 rounded-none bg-[#FEF2F2] border border-[#FECACA] flex items-center gap-2.5 text-xs text-[#991B1B]">
            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Group Listing */}
        {isLoading ? (
          <div className="py-16 text-center text-[#75787B]">Loading district groups...</div>
        ) : groups.length === 0 ? (
          <Card className="text-center py-16 p-8">
            <Compass className="w-12 h-12 text-[#53565A] mx-auto mb-3" />
            <h3 className="text-base font-medium text-[#101820]">
              No active groups found in {currentDistrict.name}
            </h3>
            <p className="text-xs text-[#75787B] max-w-md mx-auto mt-1 mb-6">
              Be the first to start a group for your desired car model and invite friends or local buyers to join.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link to={filterVariantId ? `/buyer/groups/create?variantId=${filterVariantId}` : '/buyer/groups/create'}>
                <Button variant="primary" size="md" leftIcon={<PlusCircle className="w-4 h-4" />}>
                  Start a New Group in {currentDistrict.name}
                </Button>
              </Link>
              {profile?.district_id && selectedDistrictId !== profile.district_id && (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setSelectedDistrictId(profile.district_id as string)}
                >
                  Back to My Home District
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {groups.map((group) => {
              const activeCount = group.member_count ?? 0;
              const isTargetReached = activeCount >= (group.target_members || 10);
              const daysInfo = calculateDaysUntilVisible(group.created_at, visibilityDays);
              const isAlreadyMember = joinedGroupIds.has(group.id);
              const isAlreadyBooked = bookedGroupIds.has(group.id);

              return (
                <Card key={group.id} className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="brand" size="sm">
                          {group.variant?.model?.manufacturer?.name || 'Manufacturer'}
                        </Badge>
                        <h3 className="text-lg font-medium text-[#101820]">
                          {group.variant?.model?.name} — {group.variant?.name}
                        </h3>
                        {isTargetReached && (
                          <Badge variant="milestone" size="sm">
                            <Sparkles className="w-3 h-3 text-[#53565A] mr-1" />
                            Strong Group ({activeCount}/{group.target_members})
                          </Badge>
                        )}
                        {isAlreadyMember && (
                          <Badge variant="success" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Member
                          </Badge>
                        )}
                        {isAlreadyBooked && (
                          <Badge variant="brand" size="sm">
                            Booked
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#53565A]">
                        <span className="flex items-center gap-1 font-semibold text-[#101820]">
                          <Users className="w-4 h-4 text-[#53565A]" />
                          {activeCount} Active Member{activeCount === 1 ? '' : 's'}
                        </span>
                        <span>•</span>
                        <span>
                          Target: {group.target_members} (Milestone)
                        </span>
                        <span>•</span>
                        <span>
                          Indicative Ex-Showroom:{' '}
                          <strong className="text-[#101820]">
                            {formatINR(group.variant?.ex_showroom_price)}
                          </strong>
                        </span>
                      </div>

                      {/* Visibility countdown badge */}
                      <div className="pt-2">
                        {group.is_visible_to_dealers ||
                        activeCount >= visibilityThreshold ||
                        (activeCount === 2 && daysInfo.isVisible) ? (
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#047857] bg-[#ECFDF5] px-2.5 py-1 border border-[#A7F3D0]">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#047857]" />
                            Visible to Authorized Dealerships for Quotations
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#9A3412] bg-[#FFF7ED] px-2.5 py-1 rounded-none border border-[#FDBA74]">
                            <Clock className="w-3.5 h-3.5 text-[#F06E00]" />
                            {activeCount === 2 ? (
                              <span>
                                Becomes visible to dealers in{' '}
                                <strong>{daysInfo.daysRemaining} days</strong> (or immediately at {visibilityThreshold} members)
                              </span>
                            ) : (
                              <span>
                                Becomes visible to dealers at {visibilityThreshold} members, or after {visibilityDays} days with 2 members.
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                      <Link to={`/buyer/groups/${group.id}`}>
                        <Button variant="secondary" size="md">
                          View Group
                        </Button>
                      </Link>
                      {!isAlreadyMember && !isAlreadyBooked && isHomeDistrict && (
                        <Button
                          variant="primary"
                          size="md"
                          onClick={() => setSelectedGroupToJoin(group)}
                          rightIcon={<ArrowRight className="w-4 h-4" />}
                        >
                          Join Group
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* JOIN CONFIRMATION MODAL WITH REQUIRED NOTICE (Section 2 & 3) */}
        <Modal
          isOpen={!!selectedGroupToJoin}
          onClose={() => setSelectedGroupToJoin(null)}
          title="Join Buying Group"
          description="Review platform terms before joining this district buying group."
          footer={
            <div className="flex items-center justify-end gap-3 w-full">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setSelectedGroupToJoin(null)}
                disabled={isJoining}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleConfirmJoin}
                isLoading={isJoining}
              >
                Confirm & Join Group
              </Button>
            </div>
          }
        >
          {selectedGroupToJoin && (
            <div className="space-y-4 pt-2">
              <div className="p-4 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] space-y-1.5 text-xs">
                <div className="font-medium text-[#101820] text-sm">
                  {selectedGroupToJoin.variant?.model?.name} — {selectedGroupToJoin.variant?.name}
                </div>
                <div className="text-[#53565A]">
                  District: {currentDistrict.name} ({currentDistrict.state})
                </div>
                <div className="text-[#53565A]">
                  Current Members: {selectedGroupToJoin.member_count ?? 0}
                </div>
              </div>

              {/* Mandatory Notice */}
              <div className="p-4 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#101820]">
                  <ShieldCheck className="w-4 h-4 text-[#53565A] shrink-0" />
                  <span>Joining does not oblige you to buy</span>
                </div>
                <p className="text-xs text-[#53565A] leading-relaxed">
                  Joining a group simply pools interest so authorized showrooms submit competitive quotes. You can leave the group at any time before booking without any fee or penalty.
                </p>
              </div>

              <div className="text-[11px] text-[#75787B] leading-relaxed">
                <AlertCircle className="w-3.5 h-3.5 text-[#75787B] inline mr-1" />
                Your name will be visible to fellow group members as First Name + Last Initial only (e.g., "Rahul S."). Showrooms will never see your phone or email until you choose to express interest or book.
              </div>
            </div>
          )}
        </Modal>
      </div>
    </BuyerLayout>
  );
}
