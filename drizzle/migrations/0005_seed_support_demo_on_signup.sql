CREATE OR REPLACE FUNCTION public.create_support_demo_for_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.prototypes (
    user_id, prototype_name, description, category, status, configuration, generated_content, is_demo
  ) VALUES (
    NEW.id,
    'AI Customer Support Assistant',
    'An AI-powered customer support workspace for incoming questions, conversation review, and support-ticket management.',
    'Artificial Intelligence',
    'active',
    '{"template":"support-desk","mode":"demonstration"}'::jsonb,
    '{"template":"support-desk","requirements":"","conversations":[{"id":"sample-conversation-1","customer":"Maya Chen","email":"maya@example.test","subject":"Order status update","channel":"Email","messages":[{"role":"customer","body":"Could you check when my order will arrive?","at":"10:42"},{"role":"agent","body":"I can help check that. Please share your order number.","at":"10:43"}]},{"id":"sample-conversation-2","customer":"Jordan Rivera","email":"jordan@example.test","subject":"Update account email","channel":"Chat","messages":[{"role":"customer","body":"I need to change the email on my account.","at":"09:18"},{"role":"agent","body":"I can guide you through the account settings.","at":"09:20"}]},{"id":"sample-conversation-3","customer":"Avery Patel","email":"avery@example.test","subject":"Refund request","channel":"Web","messages":[{"role":"customer","body":"How do I request a refund?","at":"Yesterday"},{"role":"agent","body":"I can help explain the refund steps. Please share the order details.","at":"Yesterday"}]}],"tickets":[{"id":"S-1042","subject":"Order status update","customer":"Maya Chen","priority":"normal","status":"open"},{"id":"S-1041","subject":"Update account email","customer":"Jordan Rivera","priority":"low","status":"pending"},{"id":"S-1040","subject":"Refund request","customer":"Avery Patel","priority":"high","status":"open"},{"id":"S-1039","subject":"Product setup question","customer":"Sam Kim","priority":"normal","status":"resolved"}]}'::jsonb,
    true
  )
  ON CONFLICT DO NOTHING;

  UPDATE public.profiles
  SET prototypes_initialized_at = COALESCE(prototypes_initialized_at, now())
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.create_support_demo_for_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER zz_create_support_demo_after_signup
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.create_support_demo_for_new_user();