import { useAuth } from '@/auth/auth-provider';
import { MemberHomeScreen } from '@/components/home/member-home-screen';
import { useDashboard } from '@/components/member/use-dashboard';
export default function Home() {
 const { user, api, signOut } = useAuth(), resource = useDashboard();
 if (!user) return null;
 return <MemberHomeScreen user={user} dashboard={resource.data} loading={resource.loading} error={resource.error} onPay={id => api.confirmBookingPayment(id)} onRetry={resource.retry} onSignOut={() => void signOut()} />;
}
