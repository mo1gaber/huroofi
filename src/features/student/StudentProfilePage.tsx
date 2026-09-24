import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Avatar } from '../../components/ui/Avatar';
import { User, Mail, Phone, Lock, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { QRCodeSVG } from 'qrcode.react';

export default function StudentProfilePage() {
  const { user, setUser } = useAuthStore();
  const { t } = useTranslation();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName, phone })
        .eq('id', user.id);

      if (error) throw error;

      if (newPassword) {
        const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
        if (pwError) throw pwError;
        setNewPassword('');
      }

      setUser({ ...user, full_name: fullName, phone });
      toast.success(t('student_pages.profile.update_success'));
    } catch (err: any) {
      toast.error(err.message || t('student_pages.profile.update_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title={t('student_pages.profile.title')}>
      <div className="max-w-2xl mx-auto space-y-6 page-enter">
        <Card className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
          <Avatar name={user?.full_name || 'U'} src={user?.avatar_url} size="xl" />
          <div>
            <h1 className="text-2xl font-bold text-gray-100">{user?.full_name}</h1>
            <p className="text-sm text-gray-400">{user?.email}</p>
            <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 capitalize border border-indigo-500/20">
              {t('student_pages.profile.role')}: {t(`nav.role_${user?.role}`) || user?.role}
            </span>
          </div>
          
          <div className="ml-auto mt-4 sm:mt-0 flex flex-col items-center bg-white p-3 rounded-xl shadow-inner">
            {user?.id && (
              <>
                <QRCodeSVG value={user.id} size={100} bgColor="#ffffff" fgColor="#000000" level="M" />
                <p className="text-[10px] text-gray-500 mt-2 text-center w-full">QR Code</p>
              </>
            )}
          </div>
        </Card>

        <Card className="space-y-6">
          <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
            <User className="h-5 w-5 text-indigo-400" /> {t('student_pages.profile.account_settings')}
          </h2>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <Input
              label={t('student_pages.profile.full_name')}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User className="h-4 w-4" />}
            />
            <Input
              label={t('student_pages.profile.email')}
              value={user?.email}
              disabled
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <Input
              label={t('student_pages.profile.phone')}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+86 138-0000-0000"
              leftIcon={<Phone className="h-4 w-4" />}
            />

            <div className="pt-4 border-t border-gray-800 space-y-4">
              <h3 className="text-sm font-semibold text-gray-200">{t('student_pages.profile.change_password')}</h3>
              <Input
                label={t('student_pages.profile.new_password')}
                type="password"
                placeholder={t('student_pages.profile.leave_blank')}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
              />
            </div>

            <Button type="submit" loading={loading} leftIcon={<Save className="h-4 w-4" />} className="w-full">
              {t('student_pages.profile.save_changes')}
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
