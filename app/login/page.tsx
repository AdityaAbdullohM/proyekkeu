import { AuroraLoginCard } from "@/components/AuroraLoginCard";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <AuroraLoginCard authError={error} />;
}
