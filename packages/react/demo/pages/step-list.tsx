import { NhswStepList } from '@dhcw/design-system-react';

export default function StepListPage() {
  return <NhswStepList steps={['Wash your hands.', 'Open the packet.', <>Read <strong>all</strong> the instructions.</>]} />;
}
