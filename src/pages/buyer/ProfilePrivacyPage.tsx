import React, { useState, useEffect } from 'react';
import { BuyerLayout } from '@/components/layout/BuyerLayout';
import { Button, Input, Select, Card, CardHeader, CardTitle, CardDescription, CardContent, Modal } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { fetchDistricts } from '@/lib/catalogService';
import { fetchBuyerBookings } from '@/lib/bookingService';
import { getWishlist, getBuyerPreferences } from '@/lib/groupService';
import { supabase } from '@/lib/supabase';
import { District } from '@/types';
import { Shield, User, Lock, Download, Trash2, AlertTriangle } from 'lucide-react';

export function ProfilePrivacyPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();

  const [districts, setDistricts] = useState<District[]>([]);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [districtId, setDistrictId] = useState(profile?.district_id || '');
  const [consentShareDetails, setConsentShareDetails] = useState(
    profile?.consent_share_details ?? true
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    fetchDistricts()
      .then((dList) => {
        setDistricts(dList);
        if (dList.length > 0) {
          setDistrictId((prev) => prev || profile?.district_id || dList[0].id);
        }
      })
      .catch(console.error);
  }, [profile?.district_id]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone);
      if (profile.district_id) setDistrictId(profile.district_id);
      setConsentShareDetails(profile.consent_share_details);
    }
  }, [profile]);

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Delete account modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isSavingProfile) return;

    const cleanPhone = phone.trim();
    if (!/^[+\d\s-]{10,16}$/.test(cleanPhone)) {
      toast({
        type: 'error',
        title: 'Invalid Phone Number',
        message: 'Enter a valid 10-digit mobile number (e.g. +91 9876543210).',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          phone: cleanPhone,
          district_id: districtId || null,
          consent_share_details: consentShareDetails,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) {
        toast({ type: 'error', title: 'Update Failed', message: error.message });
        return;
      }

      await refreshProfile();
      toast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your personal details and contact consent have been updated.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUpdatingPassword) return;

    if (newPassword.length < 8) {
      toast({ type: 'error', title: 'Password must be at least 8 characters' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ type: 'error', title: 'Passwords do not match' });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast({ type: 'error', title: 'Password Update Failed', message: error.message });
        return;
      }

      toast({ type: 'success', title: 'Password Changed Successfully' });
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Download My Data (Section 3)
  const handleDownloadData = async () => {
    if (!user) return;
    const [bookings, wishlist, preferences] = await Promise.all([
      fetchBuyerBookings(user.id),
      getWishlist(user.id),
      getBuyerPreferences(user.id),
    ]);

    const userData = {
      profile,
      bookings,
      wishlist,
      preferences,
      exportTimestamp: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(userData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `autogroup_buyer_data_${user.id.substring(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      type: 'success',
      title: 'Data Exported',
      message: 'Your personal data package has been downloaded.',
    });
  };

  const handleDeleteAccount = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase.rpc('buyer_request_account_deletion', {
        p_reason: 'User requested account deletion from Privacy Center',
      });
      if (error) throw error;
      setShowDeleteModal(false);
      toast({
        type: 'info',
        title: 'Deletion Request Submitted',
        message: 'Your account deletion request has been logged for compliance processing.',
      });
      await refreshProfile();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Could Not Submit Request',
        message: err instanceof Error ? err.message : 'Unable to request account deletion right now.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <BuyerLayout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#53565A]" />
            <h1 className="text-2xl font-medium tracking-tight text-[#101820]">
              Profile & Privacy Center
            </h1>
          </div>
          <p className="text-xs text-[#75787B] mt-1">
            Manage your personal data, dealership contact consent, and data export.
          </p>
        </div>

        {/* 1. EDIT DETAILS & CONSENT */}
        <form onSubmit={handleUpdateProfile} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-[#101820]">Personal Information</CardTitle>
              <CardDescription>
                Your phone number is strictly encrypted and never revealed to members or unbooked dealers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                leftIcon={<User className="w-4 h-4" />}
              />

              <Input
                label="Mobile Contact Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />

              <Select
                label="Registered District"
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                options={districts.map((d) => ({
                  value: d.id,
                  label: `${d.name} (${d.state})`,
                }))}
              />

              {/* Consent Toggle (Section 3) */}
              <div className="pt-2 border-t border-[#D9D9D6]">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentShareDetails}
                    onChange={(e) => setConsentShareDetails(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[#D9D9D6] bg-white text-[#101820] accent-[#101820] focus:ring-[#101820]"
                  />
                  <div className="text-xs text-[#53565A] leading-relaxed">
                    <strong>Consent to Share Contact with Quoting Dealerships:</strong> Allow AutoGroup to share my name and phone with an authorized dealership <em>only when I click "I'm interested" or "Book now"</em> on their quotation.
                  </div>
                </label>
              </div>

              <Button type="submit" variant="primary" size="md" className="mt-2" isLoading={isSavingProfile}>
                Save Profile Changes
              </Button>
            </CardContent>
          </Card>
        </form>

        {/* 2. CHANGE PASSWORD */}
        <form onSubmit={handleChangePassword}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-[#101820]">Change Password</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="New Password"
                  type="password"
                  placeholder="Min 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                />
              </div>
              <Button type="submit" variant="secondary" size="md" isLoading={isUpdatingPassword}>
                Update Password
              </Button>
            </CardContent>
          </Card>
        </form>

        {/* 3. DOWNLOAD MY DATA (GDPR / Indian DPDP Act compliance) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-[#101820]">Download My Data</CardTitle>
            <CardDescription>
              Export an archive containing your full profile, group memberships, locked quotations, and wishlist.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              size="md"
              onClick={handleDownloadData}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Export Data Archive (.JSON)
            </Button>
          </CardContent>
        </Card>

        {/* 4. DELETE ACCOUNT WITH CONFIRMATION (Section 3) */}
        <Card className="border-[#FECACA] bg-[#FEF2F2]/60">
          <CardHeader>
            <CardTitle className="text-base text-[#991B1B]">Danger Zone: Delete Account</CardTitle>
            <CardDescription className="text-[#991B1B]">
              Permanently purges your buyer account, leaves all active groups, and removes saved preferences.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile?.deletion_status === 'PENDING' ? (
              <div className="p-3 rounded-none bg-[#FFF7ED] border border-[#FDBA74] text-xs text-[#9A3412] font-medium">
                Your account deletion request is pending compliance review (submitted{' '}
                {profile.deletion_requested_at
                  ? new Date(profile.deletion_requested_at).toLocaleDateString()
                  : 'recently'}
                ).
              </div>
            ) : (
              <Button
                variant="danger"
                size="md"
                onClick={() => setShowDeleteModal(true)}
                leftIcon={<Trash2 className="w-4 h-4" />}
              >
                Delete My Account
              </Button>
            )}
          </CardContent>
        </Card>

        {/* DELETE ACCOUNT CONFIRMATION MODAL */}
        <Modal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          title="Permanently Delete Your Account?"
          description="This action is immediate and cannot be reversed."
          footer={
            <div className="flex items-center justify-end gap-3 w-full">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleDeleteAccount}
                isLoading={isDeleting}
              >
                Yes, Delete My Account
              </Button>
            </div>
          }
        >
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-none text-xs text-[#991B1B] leading-relaxed space-y-2">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0" />
              <span>Warning: Irreversible Data Deletion</span>
            </div>
            <p>
              Deleting your account will remove your active group memberships, anonymize any past group chat logs, and delete your preferences. If you have an active booked vehicle with a showroom, you will need to contact the showroom directly with your booking voucher code.
            </p>
          </div>
        </Modal>
      </div>
    </BuyerLayout>
  );
}
