export default function SiteTemplate({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="route-transition-enter">{children}</div>;
}
