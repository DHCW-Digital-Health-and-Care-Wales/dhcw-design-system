import { NhswDashboard, NhswTable } from '@dhcw/design-system-react';

export default function DashboardExample() {
  return (
    <NhswDashboard
      serviceName="Example staff service" serviceHref="/examples/dashboard" logoSrc="/dhcw-icon.svg"
      navigation={[
        { links: [{ text: 'Home', href: '/examples/dashboard', icon: 'home', current: true }, { text: 'People', href: '/filter', icon: 'people' }] },
        { text: 'Example Health Centre' },
      ]}
      chips={[{ text: 'Example user', icon: 'user' }]}
      exitHref="/" exitText="Leave the example"
    >
      <h1 className="nhsw-h1">Today</h1>
      <NhswTable caption="Clinics" head={['Clinic', 'Time']} rows={[['Flu', '9am'], ['Eye tests', '2pm']]} />
    </NhswDashboard>
  );
}
