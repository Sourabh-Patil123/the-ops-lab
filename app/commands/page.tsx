import CommandRef from '@/components/CommandRef';

export const metadata = { title: 'DevOps command reference · The Ops Lab', description: 'Everyday Linux, Git, Docker, kubectl, Terraform, Ansible and AWS CLI commands, each with what it does, an example and a Try it button.' };
export default function Page() {
  return <CommandRef />;
}
