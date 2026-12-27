import { Navigate } from 'react-router';

/** The address of the assistant from before there was one place to ask or find. */
export default function AskPage() {
  return <Navigate to="/find" replace />;
}
