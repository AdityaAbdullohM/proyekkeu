ALTER TABLE "GroupExpense"
ADD COLUMN "paymentAccountNumber" TEXT,
ADD COLUMN "qrisImagePath" TEXT;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'group-payment-qr',
  'group-payment-qr',
  false,
  800000,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Group members can upload payment QR images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'group-payment-qr'
  AND EXISTS (
    SELECT 1
    FROM public."GroupMember" AS member
    WHERE member."groupId"::text = (storage.foldername(name))[1]
      AND member."userId" = (SELECT auth.uid())
  )
);

CREATE POLICY "Group members can read payment QR images"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'group-payment-qr'
  AND EXISTS (
    SELECT 1
    FROM public."GroupMember" AS member
    WHERE member."groupId"::text = (storage.foldername(name))[1]
      AND member."userId" = (SELECT auth.uid())
  )
);

CREATE POLICY "Owners can remove their payment QR images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'group-payment-qr'
  AND owner_id = (SELECT auth.uid()::text)
  AND EXISTS (
    SELECT 1
    FROM public."GroupMember" AS member
    WHERE member."groupId"::text = (storage.foldername(name))[1]
      AND member."userId" = (SELECT auth.uid())
  )
);
