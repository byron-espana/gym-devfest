"use client";

import { updateMember } from "@/app/panel/members/actions";
import type { Member } from "@/lib/types";
import { MemberForm } from "./member-form";

export function EditMemberForm({ member }: { member: Member }) {
  return (
    <MemberForm
      action={updateMember.bind(null, member.id)}
      member={member}
      submitLabel="Guardar cambios"
    />
  );
}
