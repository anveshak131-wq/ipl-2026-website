import AdminStoriesAdvanced from '../components/AdminStoriesAdvanced';

export default function StoriesPage() {
  console.log('Advanced AI-Powered StoriesPage rendering');
  return (
    <div className="w-full">
      <div className="flex-1">
        <AdminStoriesAdvanced />
      </div>
    </div>
  );
}
