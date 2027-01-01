import { UserIcon } from "@heroicons/react/24/solid";
import { profileInitials } from "../utils/profile";

export default function ProfileBadge({ name }) {
  return (
    <span className="profile-badge" aria-hidden="true">
      {profileInitials(name) || <UserIcon width="20" />}
    </span>
  );
}
