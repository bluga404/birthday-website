import { useCallback, useEffect, useState } from 'react';
import { ApiError, getExperience, getOwnerPreview, getStatus, signIn } from '../lib/api';
import type { Auth, Experience, Role, SiteStatus } from '../lib/types';
import { AdminPanel } from '../features/admin/AdminPanel';
import { ReplyForm } from '../features/feedback/ReplyForm';
import { Letters } from '../features/letters/Letters';
import { Memories } from '../features/memories/Memories';
import { clearPrivatePhotoCache, prefetchPrivatePhoto } from '../features/memories/photoCache';
import { Entrance } from '../features/reveal/Entrance';
import { VerseQuote } from '../features/verse/VerseQuote';
import { WishCards } from '../features/wishes/WishCards';
import { WishForm } from '../features/wishes/WishForm';

type Route = { view: 'home' | 'owner' | 'contribute' | 'preview'; inviteToken: string | null };

function getRoute(): Route {
  const [path, search] = window.location.hash.slice(1).split('?');
  if (path === '/owner') return { view: 'owner', inviteToken: null };
  if (path === '/preview') return { view: 'preview', inviteToken: null };
  if (path === '/contribute') {
    return { view: 'contribute', inviteToken: new URLSearchParams(search).get('token') };
  }
  return { view: 'home', inviteToken: null };
}

export function App() {
  const [route, setRoute] = useState<Route>(getRoute);
  const [status, setStatus] = useState<SiteStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [serverOffset, setServerOffset] = useState(0);
  const [clock, setClock] = useState(0);
  const [auth, setAuth] = useState<Auth | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [experience, setExperience] = useState<Experience | null>(null);
  const [experienceError, setExperienceError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) clearPrivatePhotoCache();
  }, [auth]);

  const refreshStatus = useCallback(async () => {
    try {
      const result = await getStatus();
      setServerOffset(Date.parse(result.serverNow) - Date.now());
      setStatus(result);
      setStatusError(null);
    } catch (cause) {
      setStatusError(cause instanceof ApiError ? cause.message : 'The clock is unavailable.');
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    void refreshStatus();
    const initialClock = window.setTimeout(() => setClock(Date.now()), 0);
    const statusInterval = window.setInterval(() => {
      void refreshStatus();
    }, 15_000);
    const clockInterval = window.setInterval(() => setClock(Date.now()), 1_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refreshStatus();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(statusInterval);
      window.clearInterval(clockInterval);
      window.clearTimeout(initialClock);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refreshStatus]);

  useEffect(() => {
    if (!status || status.revealed) return;
    const remaining = Date.parse(status.revealAt) - (Date.now() + serverOffset);
    if (remaining <= 0) {
      void refreshStatus();
      return;
    }
    const timer = window.setTimeout(() => {
      void refreshStatus();
    }, remaining + 150);
    return () => window.clearTimeout(timer);
  }, [status, serverOffset, refreshStatus]);

  useEffect(() => {
    if (
      !auth ||
      route.view === 'owner' ||
      route.view === 'contribute' ||
      (route.view === 'preview' && auth.role !== 'owner') ||
      (route.view !== 'preview' && !status?.revealed)
    )
      return;
    let active = true;
    setExperience(null);
    setExperienceError(null);
    for (const id of ['hero-her-1', 'hero-her-2', 'hero-together']) {
      prefetchPrivatePhoto(auth.token, id);
    }
    const load = route.view === 'preview' ? getOwnerPreview : getExperience;
    load(auth.token)
      .then((result) => {
        if (active) setExperience(result);
      })
      .catch((cause) => {
        if (active && cause instanceof ApiError && cause.status === 401) {
          setAuth(null);
          setExperience(null);
        } else if (active)
          setExperienceError(
            cause instanceof ApiError ? cause.message : 'The story could not load.',
          );
      });
    return () => {
      active = false;
    };
  }, [auth, route.view, status?.revealed]);

  async function handleSignIn(role: Role, passphrase: string) {
    setLoginBusy(true);
    setLoginError(null);
    try {
      setAuth(await signIn(role, passphrase));
      await refreshStatus();
    } catch (cause) {
      setLoginError(cause instanceof ApiError ? cause.message : 'Please try again.');
    } finally {
      setLoginBusy(false);
    }
  }

  function lock() {
    clearPrivatePhotoCache();
    setAuth(null);
    setExperience(null);
    setExperienceError(null);
    setLoginError(null);
    window.location.hash = '#/';
    window.scrollTo({ top: 0 });
  }

  if (route.view === 'contribute') {
    return <WishForm inviteToken={route.inviteToken} status={status} />;
  }

  if (route.view === 'owner') {
    if (auth?.role !== 'owner') {
      return (
        <Entrance
          role="owner"
          status={status}
          now={clock + serverOffset}
          authorized={false}
          busy={loginBusy}
          error={loginError}
          onSignIn={(passphrase) => handleSignIn('owner', passphrase)}
        />
      );
    }
    return <AdminPanel token={auth.token} revealed={status?.revealed ?? false} onLock={lock} />;
  }

  if (route.view === 'preview' && auth?.role !== 'owner') {
    return (
      <Entrance
        role="owner"
        status={status}
        now={clock + serverOffset}
        authorized={false}
        busy={loginBusy}
        error={loginError}
        onSignIn={(passphrase) => handleSignIn('owner', passphrase)}
      />
    );
  }

  if (!auth) {
    return (
      <>
        <Entrance
          role="recipient"
          status={status}
          now={clock + serverOffset}
          authorized={false}
          busy={loginBusy}
          error={loginError}
          onSignIn={(passphrase) => handleSignIn('recipient', passphrase)}
        />
        {statusError && (
          <div className="connection-banner" role="alert">
            {statusError}{' '}
            <button type="button" onClick={() => void refreshStatus()}>
              Retry
            </button>
          </div>
        )}
      </>
    );
  }

  if (route.view !== 'preview' && !status?.revealed) {
    return (
      <>
        <Entrance
          role="recipient"
          status={status}
          now={clock + serverOffset}
          authorized
          busy={false}
          error={null}
          onSignIn={async () => {}}
        />
        {statusError && (
          <div className="connection-banner" role="alert">
            {statusError}{' '}
            <button type="button" onClick={() => void refreshStatus()}>
              Retry
            </button>
          </div>
        )}
      </>
    );
  }

  if (!experience) {
    return (
      <main className="loading-page page-shell">
        <p className="eyebrow">A LITTLE MOMENT, JUST FOR YOU</p>
        <h1>{experienceError ? 'The story needs a moment.' : 'Opening your birthday story…'}</h1>
        {experienceError && (
          <>
            <p>{experienceError}</p>
            <button
              type="button"
              onClick={() => {
                setExperienceError(null);
                void (route.view === 'preview' ? getOwnerPreview : getExperience)(auth.token)
                  .then(setExperience)
                  .catch((cause) => {
                    if (cause instanceof ApiError && cause.status === 401) setAuth(null);
                    else
                      setExperienceError(
                        cause instanceof ApiError ? cause.message : 'Please try again.',
                      );
                  });
              }}
            >
              Try again
            </button>
          </>
        )}
      </main>
    );
  }

  return (
    <div className="birthday-site">
      <header className="site-bar">
        <a href={route.view === 'preview' ? '#/preview' : '#/'} className="site-bar__brand">
          A day for you <span aria-hidden="true">✳</span>
        </a>
        <nav aria-label="Birthday sections">
          <a
            href="#memories"
            onClick={(event) => {
              if (route.view !== 'preview') return;
              event.preventDefault();
              document.getElementById('memories')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Memories
          </a>
          {(experience.letters.length > 0 || route.view === 'preview') && (
            <a
              href="#letters"
              onClick={(event) => {
                if (route.view !== 'preview') return;
                event.preventDefault();
                document.getElementById('letters')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Letter
            </a>
          )}
          <a
            href="#wishes"
            onClick={(event) => {
              if (route.view !== 'preview') return;
              event.preventDefault();
              document.getElementById('wishes')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Wishes
          </a>
          {(auth.role === 'recipient' || route.view === 'preview') && (
            <a
              href="#reply"
              onClick={(event) => {
                if (route.view !== 'preview') return;
                event.preventDefault();
                document.getElementById('reply')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Write back
            </a>
          )}
          {auth.role === 'owner' && <a href="#/owner">Review desk</a>}
        </nav>
        <button type="button" className="site-bar__lock" onClick={lock}>
          Lock
        </button>
      </header>
      {route.view === 'preview' && (
        <div className="preview-banner" role="status">
          Owner preview · Missing monthly photos show placeholders. Her reply is read only here.
        </div>
      )}
      <main>
        <Memories
          photos={experience.photos}
          heroTitle={experience.heroTitle}
          openingNote={experience.openingNote}
          token={auth.token}
          preview={route.view === 'preview'}
        />
        <VerseQuote verse={experience.verse} />
        <Letters letters={experience.letters} preview={route.view === 'preview'} />
        <WishCards wishes={experience.wishes} />
        {auth.role === 'recipient' && <ReplyForm token={auth.token} />}
        {route.view === 'preview' && <ReplyForm token={auth.token} preview />}
      </main>
      <footer className="site-footer">
        <span>A little piece of 2026, kept close.</span>
        <span>Made with love, for you.</span>
      </footer>
    </div>
  );
}
