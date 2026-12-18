import Avatar from "../../components/Avatar";
import { useSession } from "../../session";

export default function HeaderWidget() {
  const { session, setSession } = useSession();
  if (!session) return null;
  const { name, classLevel, avatar } = session.user;
  return (
    <>
      <Avatar id={avatar} size={40} />
      <span className="who-text"><b>{name}</b><small>Student · Class {classLevel}</small></span>
      <button className="btn2 sm" onClick={() => setSession(null)}>Log out</button>
    </>
  );
}
