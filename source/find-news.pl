# Lists what Anthropic, OpenAI, Google and GitHub have posted since the news was last checked, so a
# check on a quiet day costs almost nothing. Headlines only: open a page before writing about it.
#   perl source/find-news.pl           since the last check, counting that day again
#   perl source/find-news.pl 7         the last 7 days
use strict; use warnings; use utf8; use FindBin '$Bin'; use JSON::PP; use Time::Local 'timegm'; use POSIX 'strftime';
binmode STDOUT, ':utf8'; $| = 1;

my @PAGES = (
  ['Anthropic', 'https://www.anthropic.com/news'],
  ['Claude app', 'https://claude.com/changelog'],
  ['OpenAI', 'https://openai.com/news/rss.xml'],
  ['ChatGPT app', 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes'],
  ['Google', 'https://blog.google/rss/'],
  ['Gemini app', 'https://gemini.google/release-notes/'],
  ['GitHub', 'https://github.blog/changelog/feed/'],
);
my %MONTH; @MONTH{qw(jan feb mar apr may jun jul aug sep oct nov dec)} = 1 .. 12;
my $DATE = qr/(?:\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2}), (20\d\d)\b|\b(20\d\d)\.(\d\d)\.(\d\d)\b)/i;

open my $f, '<:raw', "$Bin/../docs/news.json" or die "Cannot read docs/news.json\n"; local $/;
my $news = decode_json(<$f>); close $f;
my ($y, $m, $d) = split /-/, $news->{checked};
my $since = defined $ARGV[0] ? strftime('%Y-%m-%d', gmtime(time - 86400 * $ARGV[0])) : strftime('%Y-%m-%d', gmtime(timegm(0, 0, 0, $d, $m - 1, $y)));
my %told = map { $_->{url} => 1 } @{ $news->{items} };

sub words { my $t = shift; $t =~ s/<!\[CDATA\[(.*?)\]\]>/$1/gs; $t =~ s/<[^>]+>/ /g; $t =~ s/&#(\d+);/chr $1/ge; $t =~ s/&#x([0-9a-f]+);/chr hex $1/gie;
  $t =~ s/&(amp|quot|apos|nbsp|lt|gt);/{amp=>'&',quot=>'"',apos=>"'",nbsp=>' ',lt=>'<',gt=>'>'}->{$1}/ge; $t =~ s/\s+/ /g; $t =~ s/^ | $//g; $t }
sub day { my ($mon, $day, $year, $y2, $m2, $d2) = @_; $year ? sprintf '%d-%02d-%02d', $year, $MONTH{lc $mon}, $day : "$y2-$m2-$d2" }

my $unread = 0;
for my $p (@PAGES) {
  my ($name, $url) = @$p; 
  # The page text is only ever cut up here, never run.
  my $page = do { open my $c, '-|', 'curl', '-sL', '-m', '25', '-A', 'Mozilla/5.0 (compatible; Brightbug news check)', $url or die "curl is missing\n"; local $/; <$c> } // '';
  utf8::decode($page);
  # Some pages list a story twice, and only the second time next to its own date, so the last date wins.
  my ($dates, %story) = 0;
  my $add = sub { my ($on, $title, $link) = @_; $title = words($title); return if !$title;
    if (!$link) { $link = $url } elsif ($link =~ m!^/!) { my ($root) = $url =~ m!^(https://[^/]+)!; $link = $root . $link }
    $story{ $link eq $url ? "$on$title" : $link } = [$on, $title, $link] };
  if ($page =~ /<item>/) {
    while ($page =~ /<item>(.*?)<\/item>/gs) { my $i = $1; my ($t) = $i =~ /<title>(.*?)<\/title>/s; my ($l) = $i =~ /<link>\s*(.*?)\s*<\/link>/s;
      my ($dd, $mm, $yy) = $i =~ /<pubDate>\w+, (\d+) (\w{3}) (\d{4})/ or next; $dates++; $add->(day($mm, $dd, $yy), $t, $l) }
  } else {
    $page =~ s/<(script|style|svg|nav|footer)\b.*?<\/\1>//gs;
    my $on;
    # Reads down the page: a date counts for every headline after it, until the next date.
    while ($page =~ /<h([1-4])\b[^>]*>(.*?)<\/h\1>|<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>|(?<=>)([^<>]{8,30})(?=<)/gs) {
      my ($head, $link, $row, $plain) = ($2, $3, $4, $5);
      if (defined $plain) { if ($plain =~ /^\s*$DATE\s*$/) { $on = day($1, $2, $3, $4, $5, $6); $dates++ } }
      elsif (defined $head) { if ($head =~ $DATE && length words($head) < 25) { $on = day($1, $2, $3, $4, $5, $6); $dates++ }
        elsif ($on) { my ($l) = $head =~ /href="([^"]+)"/; $add->($on, $head, $l) } }
      elsif ($row =~ $DATE) { my $when = day($1, $2, $3, $4, $5, $6); $dates++; $row =~ s/<time.*?<\/time>//s; $add->($when, $row, $link) }
      elsif ($on && $row =~ /<h([1-4])\b[^>]*>(.*?)<\/h\1>/s) { $add->($on, $2, $link) }
    }
  }
  print "== $name since $since\n";
  if (!$dates || !%story) { $unread++; print "   COULD NOT READ THIS PAGE. Open it yourself: $url\n" }
  else {
    my @new = sort { $b->[0] cmp $a->[0] } grep { $_->[0] ge $since } values %story;
    print "   nothing new\n" unless @new;
    print "   $_->[0]  $_->[1]", $_->[2] eq $url ? '' : "  $_->[2]", $told{ $_->[2] } && $_->[2] ne $url ? '  (already in the app)' : '', "\n" for @new;
  }
}
print "\n$unread of ", scalar @PAGES, " pages could not be read.\n" if $unread;
