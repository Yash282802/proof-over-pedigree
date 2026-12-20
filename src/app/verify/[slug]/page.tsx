import VerifyView from "./VerifyView";

export const instant = false;

export default async function VerifyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <VerifyView slug={slug} />;
}
