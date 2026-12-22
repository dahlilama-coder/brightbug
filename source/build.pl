# Joins the source files into one page, twice: ..\docs\index.html for phones and the web, and
# ..\course.html for the Windows version. Run it from anywhere:  perl source/build.pl
use strict; use warnings; use FindBin '$Bin'; use MIME::Base64; use Digest::SHA 'sha1_hex'; use JSON::PP;
sub get { open my $f, '<:raw', $_[0] or die "Cannot read $_[0]\n"; local $/; my $t = <$f>; $t =~ s/\r\n/\n/g if $_[0] !~ /\.(woff2|png)$/; $t }
sub put { open my $f, '>:raw', $_[0] or die "Cannot write $_[0]\n"; print $f $_[1]; close $f }

system($^X, "$Bin/check-news.pl") == 0 or die "Not built: the news file has a problem\n";
my $data = decode_json(get("$Bin/../docs/news.json"));
my $site = get("$Bin/site.txt"); $site =~ s/\s+//g;

my $page = get("$Bin/page.html");
my %fill = (styles => get("$Bin/styles.css"), map { $_ => get("$Bin/$_.js") } qw(lessons exercises labs questions mascot sounds news phone app));
$page =~ s!/\*\{\{$_\}\}\*/!$fill{$_}! for keys %fill;
my $font = encode_base64(get("$Bin/font.woff2"), '');
my $inline = JSON::PP->new->utf8->canonical->encode($data); $inline =~ s!</!<\\/!g;
$page =~ s/\{\{font\}\}/$font/; $page =~ s!/\*\{\{newsdata\}\}\*/!$inline!; $page =~ s/\{\{site\}\}/$site/;
die "A source file was not filled in\n" if $page =~ /\{\{/;

my ($web, $windows) = ($page, $page);
$web =~ s/<!--windows-->.*?<!--\/windows-->\n?//s; $web =~ s/<!--\/?web-->\n?//g;
$windows =~ s/<!--web-->.*?<!--\/web-->\n?//s; $windows =~ s/<!--\/?windows-->//g;
my $worker = get("$Bin/sw.js");
my $version = substr sha1_hex($web, $worker, map { get("$Bin/../docs/$_") } 'manifest.webmanifest', 'icons/192.png', 'icons/512.png', 'icons/maskable.png', 'icons/apple.png'), 0, 10;
$worker =~ s/\{\{version\}\}/$version/;
put("$Bin/../docs/index.html", $web); put("$Bin/../docs/sw.js", $worker); put("$Bin/../course.html", $windows);
printf "Built version %s: %d KB, news from %s, site %s\n", $version, length($web) / 1024, $data->{checked}, $site || 'not published yet';
