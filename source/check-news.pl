# Checks docs/news.json before it is published. The app leaves out anything it does not accept, without
# saying so; this says so. The limits and the list of allowed sites are read from news.js, where the app
# keeps them.
#   perl source/check-news.pl          prints "News file is fine" or every problem, and then fails
use strict; use warnings; use utf8; use FindBin '$Bin'; use JSON::PP; use POSIX 'strftime'; use Time::Local 'timegm';
binmode STDOUT, ':utf8';
sub get { open my $f, '<:raw', $_[0] or die "Cannot read $_[0]\n"; local $/; <$f> }

my $js = get("$Bin/news.js");
my ($sites) = $js =~ m!const MAKERS = /(.+)/;! or die "MAKERS is missing from news.js\n"; $sites = qr/$sites/;
my %most = $js =~ /text\((\w+(?:\??\.\w+)?), (\d+)\)/g; # such as n.title => 120
my %limit; for (keys %most) { (my $k = $_) =~ s/.*\.//; $limit{$k} = $most{$_} }
for (qw(id by title text you tool model note)) { die "The limit for '$_' is missing from news.js\n" unless $limit{$_} }
my ($items_most) = $js =~ /\.slice\(0, (\d+)\);\n\s*const newest/; my ($newest_most) = $js =~ /date\(n\.date\) && MAKERS\.test\(n\.url\)\)\.slice\(0, (\d+)\)/;
die "The number of items is missing from news.js\n" unless $items_most && $newest_most;

my @bad; my $news = eval { decode_json(get("$Bin/../docs/news.json")) };
if (!$news) { (my $e = $@) =~ s/ at \S+ line.*//s; print "This is not valid JSON: $e\n"; exit 1 }
my $tomorrow = strftime '%Y-%m-%d', gmtime(time + 86400);
sub date { my $d = shift; return 0 unless defined $d && $d =~ /^(\d{4})-(\d\d)-(\d\d)$/; eval { timegm(0, 0, 0, $3, $2 - 1, $1); 1 } && $d le $tomorrow }
sub words { my ($where, $n, @keys) = @_; for my $k (@keys) { my $v = $n->{$k};
  if (!defined $v || ref $v || $v !~ /\S/) { push @bad, "$where: '$k' is missing" }
  elsif (length $v > $limit{$k}) { push @bad, "$where: '$k' has " . length($v) . " characters, and $limit{$k} is the most" }
  elsif ($v =~ /<|&\w+;|\*\*|https?:/) { push @bad, "$where: '$k' has code or a link in it, and only plain text is shown" } } }
sub rest { my ($where, $n) = @_; push @bad, "$where: the date is missing, impossible or in the future" unless date($n->{date});
  push @bad, "$where: the link is not to a page of Anthropic, OpenAI, Google or GitHub" unless ($n->{url} // '') =~ $sites }

push @bad, "'checked' is missing, impossible or in the future" unless date($news->{checked});
my (%ids, $n); my @items = @{ $news->{items} || [] };
for my $i (@items) { my $where = 'Item ' . ++$n . ' (' . ($i->{id} // 'no id') . ')';
  words($where, $i, qw(id by title text)); words($where, $i, 'you') if defined $i->{you}; rest($where, $i);
  push @bad, "$where: this id is used twice" if $ids{ $i->{id} // '' }++;
  push @bad, "$where: 'model' must be true or left out" if defined $i->{model} && !JSON::PP::is_bool($i->{model}) }
push @bad, 'There are no items' unless @items;
push @bad, scalar(@items) . " items, and the app shows $items_most: take out the oldest" if @items > $items_most;
my @newest = @{ $news->{newest} || [] }; $n = 0;
for my $m (@newest) { my $where = 'Newest ' . ++$n; words($where, $m, qw(tool model note)); rest($where, $m) }
push @bad, scalar(@newest) . " newest models, and the app shows $newest_most" if @newest > $newest_most;

if (@bad) { print "$_\n" for @bad; print scalar(@bad), " to fix in docs/news.json\n"; exit 1 }
print 'News file is fine: ', scalar(@items), " items, checked $news->{checked}\n";
