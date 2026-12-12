import Playground from '@/components/Playground';

export const metadata = { title: 'Playground · The Ops Lab', description: 'Practise Linux, Docker and kubectl commands in a safe pretend terminal.' };
export default function Page() {
  return <Playground />;
}
