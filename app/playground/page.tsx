import Playground from '@/components/Playground';

export const metadata = { title: 'Playground · The Ops Lab', description: 'Practise Linux, Git, Docker, kubectl, Terraform, Ansible, AWS CLI and more in a safe pretend terminal. Nothing to install.' };
export default function Page() {
  return <Playground />;
}
